const algosdk = require('algosdk');
const { algodClient } = require('../../config/algorand');
const logger = require('../logger');
const db = require('../../config/database');

class TreasuryAI {
  constructor() {
    this.liquidityPools = new Map();
    this.proposals = new Map();
    this.votingPower = new Map();
    this.rebalanceThreshold = 0.1; // 10% deviation triggers rebalancing
    this.initializeDAO();
  }

  /**
   * Initialize DAO governance system
   */
  async initializeDAO() {
    try {
      await this.loadLiquidityPools();
      await this.loadActiveProposals();
      await this.calculateVotingPower();
      
      // Start automated monitoring
      this.startLiquidityMonitoring();
      
      logger.info('Treasury AI DAO system initialized');
    } catch (error) {
      logger.error('Error initializing Treasury AI:', error);
    }
  }

  /**
   * Load current liquidity pools
   */
  async loadLiquidityPools() {
    try {
      const result = await db.query(`
        SELECT 
          currency,
          total_balance,
          available_balance,
          reserved_balance,
          target_ratio,
          current_ratio,
          last_rebalance
        FROM liquidity_pools
      `);

      for (const pool of result.rows) {
        this.liquidityPools.set(pool.currency, {
          currency: pool.currency,
          totalBalance: parseFloat(pool.total_balance),
          availableBalance: parseFloat(pool.available_balance),
          reservedBalance: parseFloat(pool.reserved_balance),
          targetRatio: parseFloat(pool.target_ratio),
          currentRatio: parseFloat(pool.current_ratio),
          lastRebalance: pool.last_rebalance,
          utilizationRate: this.calculateUtilizationRate(pool)
        });
      }

      logger.info(`Loaded ${this.liquidityPools.size} liquidity pools`);
    } catch (error) {
      logger.error('Error loading liquidity pools:', error);
    }
  }

  /**
   * Load active DAO proposals
   */
  async loadActiveProposals() {
    try {
      const result = await db.query(`
        SELECT *
        FROM dao_proposals
        WHERE status = 'active' AND voting_end > NOW()
      `);

      for (const proposal of result.rows) {
        this.proposals.set(proposal.id, {
          id: proposal.id,
          title: proposal.title,
          description: proposal.description,
          type: proposal.type,
          proposer: proposal.proposer,
          votingStart: proposal.voting_start,
          votingEnd: proposal.voting_end,
          votesFor: parseInt(proposal.votes_for),
          votesAgainst: parseInt(proposal.votes_against),
          totalVotes: parseInt(proposal.total_votes),
          quorumRequired: parseInt(proposal.quorum_required),
          parameters: JSON.parse(proposal.parameters || '{}'),
          status: proposal.status
        });
      }

      logger.info(`Loaded ${this.proposals.size} active proposals`);
    } catch (error) {
      logger.error('Error loading proposals:', error);
    }
  }

  /**
   * Calculate voting power for token holders
   */
  async calculateVotingPower() {
    try {
      const result = await db.query(`
        SELECT 
          user_id,
          balance,
          stake_duration,
          governance_multiplier
        FROM user_governance_stakes
        WHERE balance > 0
      `);

      for (const stake of result.rows) {
        const baseVotingPower = parseFloat(stake.balance);
        const durationMultiplier = this.calculateDurationMultiplier(stake.stake_duration);
        const governanceMultiplier = parseFloat(stake.governance_multiplier) || 1;
        
        const totalVotingPower = baseVotingPower * durationMultiplier * governanceMultiplier;
        
        this.votingPower.set(stake.user_id, {
          baseBalance: baseVotingPower,
          durationMultiplier,
          governanceMultiplier,
          totalVotingPower,
          lastUpdated: new Date()
        });
      }

      logger.info(`Calculated voting power for ${this.votingPower.size} stakeholders`);
    } catch (error) {
      logger.error('Error calculating voting power:', error);
    }
  }

  /**
   * Analyze liquidity needs and generate rebalancing proposals
   */
  async analyzeLiquidityNeeds() {
    try {
      const analysis = {
        timestamp: new Date(),
        pools: [],
        recommendations: [],
        urgency: 'low'
      };

      for (const [currency, pool] of this.liquidityPools) {
        const poolAnalysis = await this.analyzePool(currency, pool);
        analysis.pools.push(poolAnalysis);

        if (poolAnalysis.needsRebalancing) {
          const recommendation = await this.generateRebalancingRecommendation(currency, poolAnalysis);
          analysis.recommendations.push(recommendation);
          
          if (poolAnalysis.urgency === 'high') {
            analysis.urgency = 'high';
          } else if (poolAnalysis.urgency === 'medium' && analysis.urgency === 'low') {
            analysis.urgency = 'medium';
          }
        }
      }

      // Generate cross-pool optimization recommendations
      const crossPoolRecommendations = await this.generateCrossPoolOptimizations(analysis.pools);
      analysis.recommendations.push(...crossPoolRecommendations);

      return {
        success: true,
        analysis
      };
    } catch (error) {
      logger.error('Error analyzing liquidity needs:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Analyze individual pool
   */
  async analyzePool(currency, pool) {
    try {
      // Get recent transaction volume
      const volumeResult = await db.query(`
        SELECT 
          SUM(amount) as total_volume,
          COUNT(*) as transaction_count,
          AVG(amount) as avg_amount
        FROM transactions
        WHERE currency = $1 AND created_at >= NOW() - INTERVAL '24 hours'
      `, [currency]);

      const volume = volumeResult.rows[0];
      const dailyVolume = parseFloat(volume.total_volume) || 0;
      const transactionCount = parseInt(volume.transaction_count) || 0;

      // Calculate key metrics
      const utilizationRate = pool.reservedBalance / pool.totalBalance;
      const velocityRatio = dailyVolume / pool.totalBalance;
      const deviationFromTarget = Math.abs(pool.currentRatio - pool.targetRatio);
      
      // Predict future needs
      const predictedDemand = await this.predictLiquidityDemand(currency, dailyVolume);
      
      // Determine if rebalancing is needed
      const needsRebalancing = deviationFromTarget > this.rebalanceThreshold ||
                              utilizationRate > 0.8 ||
                              pool.availableBalance < predictedDemand.next24h;

      // Determine urgency
      let urgency = 'low';
      if (utilizationRate > 0.9 || pool.availableBalance < predictedDemand.next4h) {
        urgency = 'high';
      } else if (utilizationRate > 0.8 || deviationFromTarget > this.rebalanceThreshold * 2) {
        urgency = 'medium';
      }

      return {
        currency,
        currentMetrics: {
          totalBalance: pool.totalBalance,
          availableBalance: pool.availableBalance,
          utilizationRate,
          velocityRatio,
          deviationFromTarget
        },
        recentActivity: {
          dailyVolume,
          transactionCount,
          avgTransactionSize: parseFloat(volume.avg_amount) || 0
        },
        predictions: predictedDemand,
        needsRebalancing,
        urgency,
        recommendations: this.generatePoolRecommendations(pool, utilizationRate, predictedDemand)
      };
    } catch (error) {
      logger.error(`Error analyzing pool ${currency}:`, error);
      return { currency, error: error.message };
    }
  }

  /**
   * Predict liquidity demand
   */
  async predictLiquidityDemand(currency, currentDailyVolume) {
    try {
      // Get historical data for trend analysis
      const historicalResult = await db.query(`
        SELECT 
          DATE(created_at) as date,
          SUM(amount) as daily_volume
        FROM transactions
        WHERE currency = $1 AND created_at >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(created_at)
        ORDER BY date
      `, [currency]);

      const historicalData = historicalResult.rows.map(row => ({
        date: row.date,
        volume: parseFloat(row.daily_volume)
      }));

      // Simple trend analysis (in production, use more sophisticated ML models)
      const trend = this.calculateTrend(historicalData);
      const seasonality = this.calculateSeasonality(historicalData);
      const volatility = this.calculateVolatility(historicalData);

      // Predict future demand
      const baselineDemand = currentDailyVolume || (historicalData.length > 0 ? 
        historicalData[historicalData.length - 1].volume : 1000);

      const predictions = {
        next4h: baselineDemand * 0.17 * (1 + trend) * (1 + seasonality), // 4/24 of daily
        next24h: baselineDemand * (1 + trend) * (1 + seasonality),
        next7d: baselineDemand * 7 * (1 + trend) * (1 + seasonality),
        confidence: Math.max(0.5, 1 - volatility),
        trend,
        seasonality,
        volatility
      };

      return predictions;
    } catch (error) {
      logger.error(`Error predicting demand for ${currency}:`, error);
      return {
        next4h: 1000,
        next24h: 5000,
        next7d: 35000,
        confidence: 0.5
      };
    }
  }

  /**
   * Generate rebalancing recommendation
   */
  async generateRebalancingRecommendation(currency, poolAnalysis) {
    const pool = this.liquidityPools.get(currency);
    const recommendation = {
      type: 'liquidity_rebalancing',
      currency,
      urgency: poolAnalysis.urgency,
      currentState: poolAnalysis.currentMetrics,
      targetState: {},
      actions: [],
      estimatedCost: 0,
      estimatedBenefit: 0,
      riskLevel: 'low'
    };

    // Calculate target adjustments
    if (poolAnalysis.currentMetrics.utilizationRate > 0.8) {
      // Need more liquidity
      const additionalLiquidity = poolAnalysis.predictions.next24h * 1.2 - pool.availableBalance;
      recommendation.actions.push({
        action: 'increase_liquidity',
        amount: additionalLiquidity,
        source: 'treasury_reserves',
        priority: 'high'
      });
      recommendation.estimatedCost = additionalLiquidity * 0.001; // 0.1% cost
    }

    if (poolAnalysis.currentMetrics.deviationFromTarget > this.rebalanceThreshold) {
      // Need ratio adjustment
      const targetBalance = pool.totalBalance * pool.targetRatio;
      const adjustment = targetBalance - pool.totalBalance;
      
      recommendation.actions.push({
        action: adjustment > 0 ? 'increase_allocation' : 'decrease_allocation',
        amount: Math.abs(adjustment),
        target_ratio: pool.targetRatio,
        priority: 'medium'
      });
    }

    // Calculate estimated benefits
    recommendation.estimatedBenefit = this.calculateRebalancingBenefit(poolAnalysis, recommendation.actions);

    return recommendation;
  }

  /**
   * Generate cross-pool optimizations
   */
  async generateCrossPoolOptimizations(poolAnalyses) {
    const optimizations = [];

    // Find pools with excess liquidity and those with shortages
    const excessPools = poolAnalyses.filter(p => p.currentMetrics?.utilizationRate < 0.3);
    const shortagePools = poolAnalyses.filter(p => p.currentMetrics?.utilizationRate > 0.8);

    for (const shortagePool of shortagePools) {
      for (const excessPool of excessPools) {
        if (shortagePool.currency !== excessPool.currency) {
          const optimization = {
            type: 'cross_pool_optimization',
            from: excessPool.currency,
            to: shortagePool.currency,
            amount: Math.min(
              excessPool.currentMetrics.availableBalance * 0.3,
              shortagePool.predictions.next24h * 0.5
            ),
            estimatedSavings: this.calculateCrossPoolSavings(excessPool, shortagePool),
            riskLevel: 'medium'
          };

          if (optimization.estimatedSavings > 100) { // Only if savings > $100
            optimizations.push(optimization);
          }
        }
      }
    }

    return optimizations;
  }

  /**
   * Create DAO proposal
   */
  async createProposal(proposalData) {
    try {
      const {
        title,
        description,
        type,
        proposer,
        parameters,
        votingDuration = 7 // days
      } = proposalData;

      // Validate proposer has minimum stake
      const proposerVotingPower = this.votingPower.get(proposer);
      if (!proposerVotingPower || proposerVotingPower.totalVotingPower < 1000) {
        return {
          success: false,
          error: 'Insufficient voting power to create proposal (minimum 1000 tokens required)'
        };
      }

      const proposalId = `prop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const votingStart = new Date();
      const votingEnd = new Date(votingStart.getTime() + votingDuration * 24 * 60 * 60 * 1000);

      // Calculate quorum requirement (20% of total voting power)
      const totalVotingPower = Array.from(this.votingPower.values())
        .reduce((sum, vp) => sum + vp.totalVotingPower, 0);
      const quorumRequired = Math.floor(totalVotingPower * 0.2);

      // Store proposal in database
      await db.query(`
        INSERT INTO dao_proposals 
        (id, title, description, type, proposer, voting_start, voting_end, 
         quorum_required, parameters, status, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', NOW())
      `, [
        proposalId,
        title,
        description,
        type,
        proposer,
        votingStart,
        votingEnd,
        quorumRequired,
        JSON.stringify(parameters)
      ]);

      // Add to memory
      this.proposals.set(proposalId, {
        id: proposalId,
        title,
        description,
        type,
        proposer,
        votingStart,
        votingEnd,
        votesFor: 0,
        votesAgainst: 0,
        totalVotes: 0,
        quorumRequired,
        parameters,
        status: 'active'
      });

      logger.info(`Created DAO proposal: ${proposalId}`);

      return {
        success: true,
        proposalId,
        votingEnd,
        quorumRequired
      };
    } catch (error) {
      logger.error('Error creating proposal:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Cast vote on proposal
   */
  async castVote(voteData) {
    try {
      const { proposalId, voter, vote, reason } = voteData; // vote: 'for' | 'against'

      // Validate proposal exists and is active
      const proposal = this.proposals.get(proposalId);
      if (!proposal) {
        return { success: false, error: 'Proposal not found' };
      }

      if (proposal.status !== 'active' || new Date() > proposal.votingEnd) {
        return { success: false, error: 'Voting period has ended' };
      }

      // Validate voter has voting power
      const voterPower = this.votingPower.get(voter);
      if (!voterPower) {
        return { success: false, error: 'Voter has no voting power' };
      }

      // Check if already voted
      const existingVote = await db.query(
        'SELECT * FROM dao_votes WHERE proposal_id = $1 AND voter = $2',
        [proposalId, voter]
      );

      if (existingVote.rows.length > 0) {
        return { success: false, error: 'Already voted on this proposal' };
      }

      // Record vote
      await db.query(`
        INSERT INTO dao_votes 
        (proposal_id, voter, vote, voting_power, reason, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
      `, [proposalId, voter, vote, voterPower.totalVotingPower, reason]);

      // Update proposal vote counts
      if (vote === 'for') {
        proposal.votesFor += voterPower.totalVotingPower;
      } else {
        proposal.votesAgainst += voterPower.totalVotingPower;
      }
      proposal.totalVotes += voterPower.totalVotingPower;

      // Update database
      await db.query(`
        UPDATE dao_proposals 
        SET votes_for = $1, votes_against = $2, total_votes = $3
        WHERE id = $4
      `, [proposal.votesFor, proposal.votesAgainst, proposal.totalVotes, proposalId]);

      logger.info(`Vote cast on proposal ${proposalId}: ${vote} with power ${voterPower.totalVotingPower}`);

      return {
        success: true,
        votingPower: voterPower.totalVotingPower,
        currentResults: {
          votesFor: proposal.votesFor,
          votesAgainst: proposal.votesAgainst,
          totalVotes: proposal.totalVotes,
          quorumMet: proposal.totalVotes >= proposal.quorumRequired
        }
      };
    } catch (error) {
      logger.error('Error casting vote:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Execute approved proposals
   */
  async executeProposal(proposalId) {
    try {
      const proposal = this.proposals.get(proposalId);
      if (!proposal) {
        return { success: false, error: 'Proposal not found' };
      }

      // Check if proposal passed
      const quorumMet = proposal.totalVotes >= proposal.quorumRequired;
      const majorityFor = proposal.votesFor > proposal.votesAgainst;
      const votingEnded = new Date() > proposal.votingEnd;

      if (!votingEnded) {
        return { success: false, error: 'Voting period has not ended' };
      }

      if (!quorumMet) {
        proposal.status = 'failed_quorum';
        await this.updateProposalStatus(proposalId, 'failed_quorum');
        return { success: false, error: 'Quorum not met' };
      }

      if (!majorityFor) {
        proposal.status = 'rejected';
        await this.updateProposalStatus(proposalId, 'rejected');
        return { success: false, error: 'Proposal rejected by majority' };
      }

      // Execute proposal based on type
      let executionResult;
      switch (proposal.type) {
        case 'liquidity_rebalancing':
          executionResult = await this.executeLiquidityRebalancing(proposal.parameters);
          break;
        case 'parameter_change':
          executionResult = await this.executeParameterChange(proposal.parameters);
          break;
        case 'treasury_allocation':
          executionResult = await this.executeTreasuryAllocation(proposal.parameters);
          break;
        default:
          return { success: false, error: 'Unknown proposal type' };
      }

      if (executionResult.success) {
        proposal.status = 'executed';
        await this.updateProposalStatus(proposalId, 'executed');
        
        logger.info(`Proposal ${proposalId} executed successfully`);
        
        return {
          success: true,
          executionResult,
          finalResults: {
            votesFor: proposal.votesFor,
            votesAgainst: proposal.votesAgainst,
            totalVotes: proposal.totalVotes
          }
        };
      } else {
        proposal.status = 'execution_failed';
        await this.updateProposalStatus(proposalId, 'execution_failed');
        return { success: false, error: 'Execution failed', details: executionResult.error };
      }
    } catch (error) {
      logger.error('Error executing proposal:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Execute liquidity rebalancing
   */
  async executeLiquidityRebalancing(parameters) {
    try {
      const { currency, actions } = parameters;
      const results = [];

      for (const action of actions) {
        switch (action.action) {
          case 'increase_liquidity':
            const increaseResult = await this.increaseLiquidity(currency, action.amount);
            results.push(increaseResult);
            break;
          case 'decrease_liquidity':
            const decreaseResult = await this.decreaseLiquidity(currency, action.amount);
            results.push(decreaseResult);
            break;
          case 'rebalance_ratio':
            const rebalanceResult = await this.rebalanceRatio(currency, action.target_ratio);
            results.push(rebalanceResult);
            break;
        }
      }

      return {
        success: true,
        results,
        timestamp: new Date()
      };
    } catch (error) {
      logger.error('Error executing liquidity rebalancing:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start liquidity monitoring
   */
  startLiquidityMonitoring() {
    // Monitor every 15 minutes
    setInterval(async () => {
      try {
        const analysis = await this.analyzeLiquidityNeeds();
        
        if (analysis.success && analysis.analysis.urgency === 'high') {
          // Auto-create emergency proposals for high urgency situations
          for (const recommendation of analysis.analysis.recommendations) {
            if (recommendation.urgency === 'high') {
              await this.createEmergencyProposal(recommendation);
            }
          }
        }
      } catch (error) {
        logger.error('Error in liquidity monitoring:', error);
      }
    }, 15 * 60 * 1000);

    logger.info('Liquidity monitoring started');
  }

  /**
   * Helper methods
   */
  calculateUtilizationRate(pool) {
    return pool.total_balance > 0 ? pool.reserved_balance / pool.total_balance : 0;
  }

  calculateDurationMultiplier(stakeDuration) {
    // Longer stakes get higher voting power
    const days = stakeDuration / (24 * 60 * 60 * 1000);
    if (days >= 365) return 2.0;
    if (days >= 180) return 1.5;
    if (days >= 90) return 1.2;
    if (days >= 30) return 1.1;
    return 1.0;
  }

  calculateTrend(data) {
    if (data.length < 2) return 0;
    
    const n = data.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = data.reduce((sum, d) => sum + d.volume, 0);
    const sumXY = data.reduce((sum, d, i) => sum + (d.volume * i), 0);
    const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6;
    
    return (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  }

  calculateSeasonality(data) {
    // Simple day-of-week seasonality
    const today = new Date().getDay();
    const weekendMultiplier = (today === 0 || today === 6) ? 0.8 : 1.0;
    return weekendMultiplier - 1;
  }

  calculateVolatility(data) {
    if (data.length < 2) return 0;
    
    const mean = data.reduce((sum, d) => sum + d.volume, 0) / data.length;
    const variance = data.reduce((sum, d) => sum + Math.pow(d.volume - mean, 2), 0) / data.length;
    
    return Math.sqrt(variance) / mean; // Coefficient of variation
  }

  generatePoolRecommendations(pool, utilizationRate, predictions) {
    const recommendations = [];
    
    if (utilizationRate > 0.8) {
      recommendations.push('Increase liquidity to handle demand');
    }
    
    if (predictions.confidence < 0.7) {
      recommendations.push('Gather more data to improve predictions');
    }
    
    if (pool.availableBalance < predictions.next24h) {
      recommendations.push('Prepare for potential liquidity shortage');
    }
    
    return recommendations;
  }

  calculateRebalancingBenefit(poolAnalysis, actions) {
    // Simplified benefit calculation
    let benefit = 0;
    
    if (poolAnalysis.currentMetrics.utilizationRate > 0.8) {
      benefit += 1000; // Avoid liquidity shortage
    }
    
    if (poolAnalysis.currentMetrics.deviationFromTarget > 0.1) {
      benefit += 500; // Optimize allocation
    }
    
    return benefit;
  }

  calculateCrossPoolSavings(excessPool, shortagePool) {
    // Simplified savings calculation
    const transferAmount = Math.min(
      excessPool.currentMetrics.availableBalance * 0.3,
      shortagePool.predictions.next24h * 0.5
    );
    
    return transferAmount * 0.01; // 1% savings from optimization
  }

  async updateProposalStatus(proposalId, status) {
    await db.query(
      'UPDATE dao_proposals SET status = $1, updated_at = NOW() WHERE id = $2',
      [status, proposalId]
    );
  }

  async createEmergencyProposal(recommendation) {
    const proposalData = {
      title: `Emergency Liquidity Rebalancing - ${recommendation.currency}`,
      description: `Automated emergency proposal to address critical liquidity shortage in ${recommendation.currency} pool`,
      type: 'liquidity_rebalancing',
      proposer: 'system',
      parameters: recommendation,
      votingDuration: 1 // 1 day for emergency
    };

    return await this.createProposal(proposalData);
  }

  async increaseLiquidity(currency, amount) {
    // Implementation would interact with actual liquidity sources
    logger.info(`Increasing ${currency} liquidity by ${amount}`);
    return { success: true, amount, currency };
  }

  async decreaseLiquidity(currency, amount) {
    // Implementation would reduce liquidity allocation
    logger.info(`Decreasing ${currency} liquidity by ${amount}`);
    return { success: true, amount, currency };
  }

  async rebalanceRatio(currency, targetRatio) {
    // Implementation would adjust pool ratios
    logger.info(`Rebalancing ${currency} to ratio ${targetRatio}`);
    return { success: true, currency, targetRatio };
  }

  async executeParameterChange(parameters) {
    // Implementation would update system parameters
    logger.info('Executing parameter change:', parameters);
    return { success: true, parameters };
  }

  async executeTreasuryAllocation(parameters) {
    // Implementation would allocate treasury funds
    logger.info('Executing treasury allocation:', parameters);
    return { success: true, parameters };
  }
}

module.exports = new TreasuryAI();