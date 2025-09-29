const logger = require('../logger');
const db = require('../../config/database');
const algorandService = require('../algorandService');

class ArbitrationAI {
  constructor() {
    this.disputeQueue = new Map();
    this.arbitrators = new Map();
    this.escrowContracts = new Map();
    this.resolutionRules = new Map();
    this.initializeArbitrationSystem();
  }

  /**
   * Initialize arbitration system
   */
  async initializeArbitrationSystem() {
    try {
      await this.loadActiveDisputes();
      await this.loadArbitrators();
      await this.loadEscrowContracts();
      await this.initializeResolutionRules();
      
      // Start automated dispute processing
      this.startDisputeProcessing();
      
      logger.info('Arbitration AI system initialized');
    } catch (error) {
      logger.error('Error initializing Arbitration AI:', error);
    }
  }

  /**
   * Load active disputes
   */
  async loadActiveDisputes() {
    try {
      const result = await db.query(`
        SELECT * FROM disputes 
        WHERE status IN ('open', 'in_review', 'awaiting_evidence')
        ORDER BY created_at ASC
      `);

      for (const dispute of result.rows) {
        this.disputeQueue.set(dispute.id, {
          id: dispute.id,
          transactionId: dispute.transaction_id,
          complainant: dispute.complainant,
          respondent: dispute.respondent,
          type: dispute.type,
          description: dispute.description,
          amount: parseFloat(dispute.amount),
          currency: dispute.currency,
          status: dispute.status,
          priority: dispute.priority,
          evidence: JSON.parse(dispute.evidence || '[]'),
          createdAt: dispute.created_at,
          deadline: dispute.deadline
        });
      }

      logger.info(`Loaded ${this.disputeQueue.size} active disputes`);
    } catch (error) {
      logger.error('Error loading disputes:', error);
    }
  }

  /**
   * Load arbitrators
   */
  async loadArbitrators() {
    try {
      const result = await db.query(`
        SELECT * FROM arbitrators 
        WHERE status = 'active' AND available = true
      `);

      for (const arbitrator of result.rows) {
        this.arbitrators.set(arbitrator.id, {
          id: arbitrator.id,
          name: arbitrator.name,
          specializations: JSON.parse(arbitrator.specializations || '[]'),
          rating: parseFloat(arbitrator.rating),
          casesHandled: parseInt(arbitrator.cases_handled),
          currentCaseload: parseInt(arbitrator.current_caseload),
          maxCaseload: parseInt(arbitrator.max_caseload),
          languages: JSON.parse(arbitrator.languages || '["en"]'),
          hourlyRate: parseFloat(arbitrator.hourly_rate),
          available: arbitrator.available
        });
      }

      logger.info(`Loaded ${this.arbitrators.size} available arbitrators`);
    } catch (error) {
      logger.error('Error loading arbitrators:', error);
    }
  }

  /**
   * Load escrow contracts
   */
  async loadEscrowContracts() {
    try {
      const result = await db.query(`
        SELECT * FROM escrow_contracts 
        WHERE status IN ('active', 'disputed')
      `);

      for (const contract of result.rows) {
        this.escrowContracts.set(contract.id, {
          id: contract.id,
          transactionId: contract.transaction_id,
          algorandContractId: contract.algorand_contract_id,
          amount: parseFloat(contract.amount),
          currency: contract.currency,
          buyer: contract.buyer,
          seller: contract.seller,
          terms: JSON.parse(contract.terms || '{}'),
          status: contract.status,
          releaseConditions: JSON.parse(contract.release_conditions || '[]'),
          disputeId: contract.dispute_id,
          createdAt: contract.created_at,
          expiresAt: contract.expires_at
        });
      }

      logger.info(`Loaded ${this.escrowContracts.size} active escrow contracts`);
    } catch (error) {
      logger.error('Error loading escrow contracts:', error);
    }
  }

  /**
   * Initialize resolution rules
   */
  initializeResolutionRules() {
    const rules = {
      'payment_not_received': {
        autoResolvable: true,
        evidenceRequired: ['transaction_proof', 'communication_logs'],
        timeLimit: 72, // hours
        resolutionLogic: this.resolvePaymentNotReceived.bind(this)
      },
      
      'service_not_delivered': {
        autoResolvable: false,
        evidenceRequired: ['service_agreement', 'delivery_proof', 'communication_logs'],
        timeLimit: 168, // 7 days
        resolutionLogic: this.resolveServiceNotDelivered.bind(this)
      },
      
      'quality_dispute': {
        autoResolvable: false,
        evidenceRequired: ['quality_evidence', 'service_agreement', 'photos_videos'],
        timeLimit: 120, // 5 days
        resolutionLogic: this.resolveQualityDispute.bind(this)
      },
      
      'unauthorized_transaction': {
        autoResolvable: true,
        evidenceRequired: ['identity_verification', 'device_logs', 'location_data'],
        timeLimit: 24, // hours
        resolutionLogic: this.resolveUnauthorizedTransaction.bind(this)
      },
      
      'refund_request': {
        autoResolvable: true,
        evidenceRequired: ['original_transaction', 'refund_policy', 'reason'],
        timeLimit: 48, // hours
        resolutionLogic: this.resolveRefundRequest.bind(this)
      }
    };

    for (const [type, rule] of Object.entries(rules)) {
      this.resolutionRules.set(type, rule);
    }

    logger.info('Resolution rules initialized');
  }

  /**
   * Create new dispute
   */
  async createDispute(disputeData) {
    try {
      const {
        transactionId,
        complainant,
        respondent,
        type,
        description,
        amount,
        currency,
        evidence = []
      } = disputeData;

      // Validate dispute type
      if (!this.resolutionRules.has(type)) {
        return {
          success: false,
          error: 'Invalid dispute type'
        };
      }

      // Check if dispute already exists for this transaction
      const existingDispute = await db.query(
        'SELECT id FROM disputes WHERE transaction_id = $1 AND status NOT IN (\'resolved\', \'closed\')',
        [transactionId]
      );

      if (existingDispute.rows.length > 0) {
        return {
          success: false,
          error: 'Dispute already exists for this transaction'
        };
      }

      const disputeId = `dispute_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const rule = this.resolutionRules.get(type);
      const deadline = new Date(Date.now() + rule.timeLimit * 60 * 60 * 1000);

      // Create dispute in database
      await db.query(`
        INSERT INTO disputes 
        (id, transaction_id, complainant, respondent, type, description, amount, currency, 
         status, priority, evidence, deadline, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'open', 'medium', $9, $10, NOW())
      `, [
        disputeId,
        transactionId,
        complainant,
        respondent,
        type,
        description,
        amount,
        currency,
        JSON.stringify(evidence),
        deadline
      ]);

      // Add to queue
      this.disputeQueue.set(disputeId, {
        id: disputeId,
        transactionId,
        complainant,
        respondent,
        type,
        description,
        amount,
        currency,
        status: 'open',
        priority: 'medium',
        evidence,
        createdAt: new Date(),
        deadline
      });

      // Create escrow if transaction involves funds
      if (amount > 0) {
        await this.createEscrowContract(disputeId, transactionId, amount, currency);
      }

      // Attempt auto-resolution if applicable
      if (rule.autoResolvable) {
        setTimeout(() => {
          this.attemptAutoResolution(disputeId);
        }, 5000); // Give 5 seconds for evidence to be submitted
      } else {
        // Assign to arbitrator
        await this.assignArbitrator(disputeId);
      }

      logger.info(`Created dispute: ${disputeId}`);

      return {
        success: true,
        disputeId,
        deadline,
        autoResolvable: rule.autoResolvable,
        evidenceRequired: rule.evidenceRequired
      };
    } catch (error) {
      logger.error('Error creating dispute:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Submit evidence for dispute
   */
  async submitEvidence(evidenceData) {
    try {
      const {
        disputeId,
        submittedBy,
        evidenceType,
        description,
        attachments = [],
        metadata = {}
      } = evidenceData;

      const dispute = this.disputeQueue.get(disputeId);
      if (!dispute) {
        return { success: false, error: 'Dispute not found' };
      }

      if (dispute.status === 'resolved' || dispute.status === 'closed') {
        return { success: false, error: 'Cannot submit evidence to closed dispute' };
      }

      // Validate submitter
      if (submittedBy !== dispute.complainant && submittedBy !== dispute.respondent) {
        return { success: false, error: 'Only dispute parties can submit evidence' };
      }

      const evidence = {
        id: `evidence_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        disputeId,
        submittedBy,
        evidenceType,
        description,
        attachments,
        metadata,
        submittedAt: new Date(),
        verified: false
      };

      // Store evidence
      await db.query(`
        INSERT INTO dispute_evidence 
        (id, dispute_id, submitted_by, evidence_type, description, attachments, metadata, submitted_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      `, [
        evidence.id,
        disputeId,
        submittedBy,
        evidenceType,
        description,
        JSON.stringify(attachments),
        JSON.stringify(metadata)
      ]);

      // Update dispute evidence list
      dispute.evidence.push(evidence);

      // Update dispute status if needed
      if (dispute.status === 'awaiting_evidence') {
        dispute.status = 'in_review';
        await this.updateDisputeStatus(disputeId, 'in_review');
      }

      // Check if auto-resolution is possible
      const rule = this.resolutionRules.get(dispute.type);
      if (rule.autoResolvable && this.hasRequiredEvidence(dispute, rule.evidenceRequired)) {
        await this.attemptAutoResolution(disputeId);
      }

      logger.info(`Evidence submitted for dispute ${disputeId}: ${evidenceType}`);

      return {
        success: true,
        evidenceId: evidence.id,
        disputeStatus: dispute.status
      };
    } catch (error) {
      logger.error('Error submitting evidence:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Assign arbitrator to dispute
   */
  async assignArbitrator(disputeId) {
    try {
      const dispute = this.disputeQueue.get(disputeId);
      if (!dispute) {
        return { success: false, error: 'Dispute not found' };
      }

      // Find best arbitrator for this dispute
      const bestArbitrator = this.findBestArbitrator(dispute);
      
      if (!bestArbitrator) {
        return { success: false, error: 'No available arbitrators' };
      }

      // Assign arbitrator
      await db.query(`
        UPDATE disputes 
        SET arbitrator_id = $1, status = 'assigned', updated_at = NOW()
        WHERE id = $2
      `, [bestArbitrator.id, disputeId]);

      // Update arbitrator caseload
      bestArbitrator.currentCaseload += 1;
      if (bestArbitrator.currentCaseload >= bestArbitrator.maxCaseload) {
        bestArbitrator.available = false;
      }

      await db.query(`
        UPDATE arbitrators 
        SET current_caseload = $1, available = $2, updated_at = NOW()
        WHERE id = $3
      `, [bestArbitrator.currentCaseload, bestArbitrator.available, bestArbitrator.id]);

      dispute.status = 'assigned';
      dispute.arbitratorId = bestArbitrator.id;

      logger.info(`Assigned arbitrator ${bestArbitrator.id} to dispute ${disputeId}`);

      return {
        success: true,
        arbitratorId: bestArbitrator.id,
        arbitratorName: bestArbitrator.name
      };
    } catch (error) {
      logger.error('Error assigning arbitrator:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Find best arbitrator for dispute
   */
  findBestArbitrator(dispute) {
    const availableArbitrators = Array.from(this.arbitrators.values())
      .filter(arbitrator => 
        arbitrator.available && 
        arbitrator.currentCaseload < arbitrator.maxCaseload
      );

    if (availableArbitrators.length === 0) {
      return null;
    }

    // Score arbitrators based on specialization, rating, and workload
    const scoredArbitrators = availableArbitrators.map(arbitrator => {
      let score = 0;

      // Specialization match
      if (arbitrator.specializations.includes(dispute.type)) {
        score += 30;
      }

      // Rating (0-5 scale, convert to 0-25 points)
      score += arbitrator.rating * 5;

      // Experience (cases handled, max 20 points)
      score += Math.min(arbitrator.casesHandled / 10, 20);

      // Workload (prefer less busy arbitrators, max 15 points)
      const workloadRatio = arbitrator.currentCaseload / arbitrator.maxCaseload;
      score += (1 - workloadRatio) * 15;

      // Amount handling capability (for high-value disputes)
      if (dispute.amount > 10000 && arbitrator.specializations.includes('high_value')) {
        score += 10;
      }

      return { arbitrator, score };
    });

    // Sort by score and return best match
    scoredArbitrators.sort((a, b) => b.score - a.score);
    return scoredArbitrators[0].arbitrator;
  }

  /**
   * Attempt automatic resolution
   */
  async attemptAutoResolution(disputeId) {
    try {
      const dispute = this.disputeQueue.get(disputeId);
      if (!dispute) {
        return { success: false, error: 'Dispute not found' };
      }

      const rule = this.resolutionRules.get(dispute.type);
      if (!rule.autoResolvable) {
        return { success: false, error: 'Dispute not auto-resolvable' };
      }

      // Check if required evidence is available
      if (!this.hasRequiredEvidence(dispute, rule.evidenceRequired)) {
        dispute.status = 'awaiting_evidence';
        await this.updateDisputeStatus(disputeId, 'awaiting_evidence');
        return { success: false, error: 'Required evidence not available' };
      }

      // Apply resolution logic
      const resolution = await rule.resolutionLogic(dispute);

      if (resolution.success) {
        // Execute resolution
        await this.executeResolution(disputeId, resolution);
        
        logger.info(`Auto-resolved dispute ${disputeId}: ${resolution.decision}`);
        
        return {
          success: true,
          resolution: resolution.decision,
          reasoning: resolution.reasoning
        };
      } else {
        // Escalate to human arbitrator
        await this.assignArbitrator(disputeId);
        
        return {
          success: false,
          error: 'Auto-resolution failed, escalated to arbitrator'
        };
      }
    } catch (error) {
      logger.error('Error in auto-resolution:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Execute dispute resolution
   */
  async executeResolution(disputeId, resolution) {
    try {
      const dispute = this.disputeQueue.get(disputeId);
      
      // Update dispute status
      await db.query(`
        UPDATE disputes 
        SET status = 'resolved', resolution = $1, resolved_at = NOW(), updated_at = NOW()
        WHERE id = $2
      `, [JSON.stringify(resolution), disputeId]);

      // Execute financial resolution if applicable
      if (resolution.financialAction) {
        await this.executeFinancialAction(dispute, resolution.financialAction);
      }

      // Release or redistribute escrow funds
      if (dispute.amount > 0) {
        await this.resolveEscrow(disputeId, resolution);
      }

      // Update dispute in memory
      dispute.status = 'resolved';
      dispute.resolution = resolution;
      dispute.resolvedAt = new Date();

      // Notify parties
      await this.notifyParties(dispute, resolution);

      logger.info(`Executed resolution for dispute ${disputeId}`);
    } catch (error) {
      logger.error('Error executing resolution:', error);
      throw error;
    }
  }

  /**
   * Create escrow contract
   */
  async createEscrowContract(disputeId, transactionId, amount, currency) {
    try {
      const contractId = `escrow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Create Algorand smart contract for escrow
      const algorandContract = await this.createAlgorandEscrow(amount, currency);
      
      const escrowContract = {
        id: contractId,
        transactionId,
        disputeId,
        algorandContractId: algorandContract.contractId,
        amount,
        currency,
        status: 'active',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      };

      // Store in database
      await db.query(`
        INSERT INTO escrow_contracts 
        (id, transaction_id, dispute_id, algorand_contract_id, amount, currency, status, created_at, expires_at)
        VALUES ($1, $2, $3, $4, $5, $6, 'active', NOW(), $7)
      `, [
        contractId,
        transactionId,
        disputeId,
        algorandContract.contractId,
        amount,
        currency,
        escrowContract.expiresAt
      ]);

      // Add to memory
      this.escrowContracts.set(contractId, escrowContract);

      logger.info(`Created escrow contract: ${contractId}`);

      return { success: true, contractId };
    } catch (error) {
      logger.error('Error creating escrow contract:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create Algorand escrow smart contract
   */
  async createAlgorandEscrow(amount, currency) {
    try {
      // Mock implementation - in production, deploy actual Algorand smart contract
      const contractId = `algo_contract_${Date.now()}`;
      
      // Smart contract would include:
      // - Escrow logic
      // - Multi-signature requirements
      // - Time-based release conditions
      // - Dispute resolution hooks
      
      logger.info(`Created Algorand escrow contract: ${contractId} for ${amount} ${currency}`);
      
      return {
        success: true,
        contractId,
        address: `ESCROW${Math.random().toString(36).substr(2, 20).toUpperCase()}`,
        amount,
        currency
      };
    } catch (error) {
      logger.error('Error creating Algorand escrow:', error);
      throw error;
    }
  }

  /**
   * Resolve escrow based on dispute resolution
   */
  async resolveEscrow(disputeId, resolution) {
    try {
      const escrowContract = Array.from(this.escrowContracts.values())
        .find(contract => contract.disputeId === disputeId);

      if (!escrowContract) {
        logger.warn(`No escrow contract found for dispute ${disputeId}`);
        return;
      }

      const { financialAction } = resolution;
      
      // Execute escrow resolution on Algorand
      const escrowResolution = await this.executeAlgorandEscrowResolution(
        escrowContract.algorandContractId,
        financialAction
      );

      if (escrowResolution.success) {
        // Update escrow status
        escrowContract.status = 'resolved';
        await db.query(`
          UPDATE escrow_contracts 
          SET status = 'resolved', resolved_at = NOW(), resolution_tx = $1
          WHERE id = $2
        `, [escrowResolution.txId, escrowContract.id]);

        logger.info(`Resolved escrow contract: ${escrowContract.id}`);
      }
    } catch (error) {
      logger.error('Error resolving escrow:', error);
      throw error;
    }
  }

  /**
   * Execute Algorand escrow resolution
   */
  async executeAlgorandEscrowResolution(contractId, financialAction) {
    try {
      // Mock implementation - in production, interact with actual smart contract
      const txId = `escrow_resolution_${Date.now()}`;
      
      logger.info(`Executed Algorand escrow resolution: ${contractId}, action: ${JSON.stringify(financialAction)}`);
      
      return {
        success: true,
        txId,
        action: financialAction
      };
    } catch (error) {
      logger.error('Error executing Algorand escrow resolution:', error);
      throw error;
    }
  }

  /**
   * Resolution logic for different dispute types
   */
  async resolvePaymentNotReceived(dispute) {
    try {
      // Check transaction proof
      const transactionEvidence = dispute.evidence.find(e => e.evidenceType === 'transaction_proof');
      
      if (transactionEvidence) {
        // Verify transaction on blockchain
        const transactionExists = await this.verifyTransactionOnBlockchain(
          transactionEvidence.metadata.txId
        );

        if (transactionExists) {
          return {
            success: true,
            decision: 'favor_respondent',
            reasoning: 'Transaction proof verified on blockchain',
            financialAction: null
          };
        } else {
          return {
            success: true,
            decision: 'favor_complainant',
            reasoning: 'Transaction not found on blockchain',
            financialAction: {
              type: 'refund',
              amount: dispute.amount,
              recipient: dispute.complainant
            }
          };
        }
      }

      return {
        success: false,
        error: 'Insufficient evidence for auto-resolution'
      };
    } catch (error) {
      logger.error('Error in payment not received resolution:', error);
      return { success: false, error: error.message };
    }
  }

  async resolveUnauthorizedTransaction(dispute) {
    try {
      // Analyze device and location evidence
      const deviceEvidence = dispute.evidence.find(e => e.evidenceType === 'device_logs');
      const locationEvidence = dispute.evidence.find(e => e.evidenceType === 'location_data');

      let suspiciousActivity = 0;

      if (deviceEvidence) {
        // Check for new device usage
        if (deviceEvidence.metadata.isNewDevice) {
          suspiciousActivity += 30;
        }
      }

      if (locationEvidence) {
        // Check for unusual location
        if (locationEvidence.metadata.isUnusualLocation) {
          suspiciousActivity += 40;
        }
      }

      if (suspiciousActivity >= 50) {
        return {
          success: true,
          decision: 'favor_complainant',
          reasoning: 'High probability of unauthorized access detected',
          financialAction: {
            type: 'refund',
            amount: dispute.amount,
            recipient: dispute.complainant
          }
        };
      } else {
        return {
          success: true,
          decision: 'favor_respondent',
          reasoning: 'No clear evidence of unauthorized access',
          financialAction: null
        };
      }
    } catch (error) {
      logger.error('Error in unauthorized transaction resolution:', error);
      return { success: false, error: error.message };
    }
  }

  async resolveRefundRequest(dispute) {
    try {
      const policyEvidence = dispute.evidence.find(e => e.evidenceType === 'refund_policy');
      const reasonEvidence = dispute.evidence.find(e => e.evidenceType === 'reason');

      if (policyEvidence && reasonEvidence) {
        const policy = policyEvidence.metadata.policy;
        const reason = reasonEvidence.metadata.reason;

        // Check if reason is covered by policy
        const validReasons = policy.validReasons || [];
        const timeLimit = policy.timeLimitHours || 24;
        
        const transactionTime = new Date(dispute.createdAt);
        const requestTime = new Date();
        const hoursDiff = (requestTime - transactionTime) / (1000 * 60 * 60);

        if (validReasons.includes(reason) && hoursDiff <= timeLimit) {
          return {
            success: true,
            decision: 'favor_complainant',
            reasoning: `Refund request valid under policy: ${reason}`,
            financialAction: {
              type: 'refund',
              amount: dispute.amount * (policy.refundPercentage || 1),
              recipient: dispute.complainant
            }
          };
        }
      }

      return {
        success: false,
        error: 'Refund request does not meet policy requirements'
      };
    } catch (error) {
      logger.error('Error in refund request resolution:', error);
      return { success: false, error: error.message };
    }
  }

  async resolveServiceNotDelivered(dispute) {
    // This requires human arbitrator due to complexity
    return {
      success: false,
      error: 'Service delivery disputes require human arbitration'
    };
  }

  async resolveQualityDispute(dispute) {
    // This requires human arbitrator due to subjective nature
    return {
      success: false,
      error: 'Quality disputes require human arbitration'
    };
  }

  /**
   * Helper methods
   */
  hasRequiredEvidence(dispute, requiredTypes) {
    const submittedTypes = dispute.evidence.map(e => e.evidenceType);
    return requiredTypes.every(type => submittedTypes.includes(type));
  }

  async verifyTransactionOnBlockchain(txId) {
    try {
      // Mock verification - in production, query actual blockchain
      return Math.random() > 0.3; // 70% chance transaction exists
    } catch (error) {
      logger.error('Error verifying transaction:', error);
      return false;
    }
  }

  async updateDisputeStatus(disputeId, status) {
    await db.query(
      'UPDATE disputes SET status = $1, updated_at = NOW() WHERE id = $2',
      [status, disputeId]
    );
  }

  async executeFinancialAction(dispute, action) {
    try {
      switch (action.type) {
        case 'refund':
          await this.processRefund(action.recipient, action.amount, dispute.currency);
          break;
        case 'partial_refund':
          await this.processRefund(action.recipient, action.amount, dispute.currency);
          break;
        case 'compensation':
          await this.processCompensation(action.recipient, action.amount, dispute.currency);
          break;
        default:
          logger.warn(`Unknown financial action type: ${action.type}`);
      }
    } catch (error) {
      logger.error('Error executing financial action:', error);
      throw error;
    }
  }

  async processRefund(recipient, amount, currency) {
    // Mock implementation - in production, integrate with payment system
    logger.info(`Processing refund: ${amount} ${currency} to ${recipient}`);
  }

  async processCompensation(recipient, amount, currency) {
    // Mock implementation - in production, integrate with payment system
    logger.info(`Processing compensation: ${amount} ${currency} to ${recipient}`);
  }

  async notifyParties(dispute, resolution) {
    try {
      // Send notifications to both parties
      const notification = {
        disputeId: dispute.id,
        resolution: resolution.decision,
        reasoning: resolution.reasoning,
        timestamp: new Date()
      };

      // Mock notification - in production, send actual notifications
      logger.info(`Notifying parties of dispute ${dispute.id} resolution: ${resolution.decision}`);
    } catch (error) {
      logger.error('Error notifying parties:', error);
    }
  }

  startDisputeProcessing() {
    // Process disputes every 5 minutes
    setInterval(async () => {
      try {
        for (const [disputeId, dispute] of this.disputeQueue) {
          if (dispute.status === 'open' && new Date() > dispute.deadline) {
            // Auto-close expired disputes
            await this.closeExpiredDispute(disputeId);
          }
        }
      } catch (error) {
        logger.error('Error in dispute processing:', error);
      }
    }, 5 * 60 * 1000);

    logger.info('Dispute processing started');
  }

  async closeExpiredDispute(disputeId) {
    try {
      const dispute = this.disputeQueue.get(disputeId);
      
      await db.query(`
        UPDATE disputes 
        SET status = 'expired', updated_at = NOW()
        WHERE id = $1
      `, [disputeId]);

      dispute.status = 'expired';
      
      logger.info(`Closed expired dispute: ${disputeId}`);
    } catch (error) {
      logger.error('Error closing expired dispute:', error);
    }
  }
}

module.exports = new ArbitrationAI();