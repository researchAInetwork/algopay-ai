const express = require('express');
const { body, validationResult } = require('express-validator');
const complianceAI = require('../services/ai/complianceAI');
const fxOptimizer = require('../services/ai/fxOptimizer');
const fraudAI = require('../services/ai/fraudAI');
const treasuryAI = require('../services/ai/treasuryAI');
const conversationalAI = require('../services/ai/conversationalAI');
const arbitrationAI = require('../services/ai/arbitrationAI');
const logger = require('../services/logger');

const router = express.Router();

// Middleware to check validation results
const checkValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  next();
};

/**
 * Compliance AI Routes
 */

// Check transaction compliance
router.post('/compliance/check', [
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('currency').isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters'),
  body('fromCountry').isLength({ min: 2, max: 2 }).withMessage('From country must be 2 characters'),
  body('toCountry').isLength({ min: 2, max: 2 }).withMessage('To country must be 2 characters'),
  body('customerData').isObject().withMessage('Customer data must be an object')
], checkValidation, async (req, res) => {
  try {
    const result = await complianceAI.checkTransactionCompliance(req.body);
    res.json(result);
  } catch (error) {
    logger.error('Error checking compliance:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Update compliance rules
router.post('/compliance/update-rules', async (req, res) => {
  try {
    const result = await complianceAI.updateGlobalRules();
    res.json(result);
  } catch (error) {
    logger.error('Error updating compliance rules:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Generate compliance report
router.get('/compliance/report', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const result = await complianceAI.generateComplianceReport(
      new Date(startDate),
      new Date(endDate)
    );
    res.json(result);
  } catch (error) {
    logger.error('Error generating compliance report:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * FX Optimizer Routes
 */

// Predict optimal FX rate
router.post('/fx/predict', [
  body('fromCurrency').isLength({ min: 3, max: 3 }).withMessage('From currency must be 3 characters'),
  body('toCurrency').isLength({ min: 3, max: 3 }).withMessage('To currency must be 3 characters'),
  body('amount').isNumeric().withMessage('Amount must be a number')
], checkValidation, async (req, res) => {
  try {
    const { fromCurrency, toCurrency, amount, timeHorizon } = req.body;
    const result = await fxOptimizer.predictOptimalRate(fromCurrency, toCurrency, amount, timeHorizon);
    res.json(result);
  } catch (error) {
    logger.error('Error predicting FX rate:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Find optimal routing
router.post('/fx/route', [
  body('fromCurrency').isLength({ min: 3, max: 3 }).withMessage('From currency must be 3 characters'),
  body('toCurrency').isLength({ min: 3, max: 3 }).withMessage('To currency must be 3 characters'),
  body('amount').isNumeric().withMessage('Amount must be a number')
], checkValidation, async (req, res) => {
  try {
    const { fromCurrency, toCurrency, amount, priority } = req.body;
    const result = await fxOptimizer.findOptimalRoute(fromCurrency, toCurrency, amount, priority);
    res.json(result);
  } catch (error) {
    logger.error('Error finding optimal route:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * Fraud AI Routes
 */

// Analyze transaction for fraud
router.post('/fraud/analyze', [
  body('userId').notEmpty().withMessage('User ID is required'),
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('currency').isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters')
], checkValidation, async (req, res) => {
  try {
    const result = await fraudAI.analyzeTransaction(req.body);
    res.json(result);
  } catch (error) {
    logger.error('Error analyzing fraud:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * Treasury AI Routes
 */

// Analyze liquidity needs
router.get('/treasury/liquidity-analysis', async (req, res) => {
  try {
    const result = await treasuryAI.analyzeLiquidityNeeds();
    res.json(result);
  } catch (error) {
    logger.error('Error analyzing liquidity:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Create DAO proposal
router.post('/treasury/proposals', [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('type').notEmpty().withMessage('Type is required'),
  body('proposer').notEmpty().withMessage('Proposer is required')
], checkValidation, async (req, res) => {
  try {
    const result = await treasuryAI.createProposal(req.body);
    res.json(result);
  } catch (error) {
    logger.error('Error creating proposal:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Cast vote on proposal
router.post('/treasury/vote', [
  body('proposalId').notEmpty().withMessage('Proposal ID is required'),
  body('voter').notEmpty().withMessage('Voter is required'),
  body('vote').isIn(['for', 'against']).withMessage('Vote must be for or against')
], checkValidation, async (req, res) => {
  try {
    const result = await treasuryAI.castVote(req.body);
    res.json(result);
  } catch (error) {
    logger.error('Error casting vote:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Execute proposal
router.post('/treasury/execute/:proposalId', async (req, res) => {
  try {
    const { proposalId } = req.params;
    const result = await treasuryAI.executeProposal(proposalId);
    res.json(result);
  } catch (error) {
    logger.error('Error executing proposal:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * Conversational AI Routes
 */

// Process text message
router.post('/chat/message', [
  body('userId').notEmpty().withMessage('User ID is required'),
  body('message').notEmpty().withMessage('Message is required')
], checkValidation, async (req, res) => {
  try {
    const result = await conversationalAI.processMessage(req.body);
    res.json(result);
  } catch (error) {
    logger.error('Error processing message:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Process voice message
router.post('/chat/voice', async (req, res) => {
  try {
    const result = await conversationalAI.processVoiceMessage(req.body);
    res.json(result);
  } catch (error) {
    logger.error('Error processing voice message:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * Arbitration AI Routes
 */

// Create dispute
router.post('/arbitration/disputes', [
  body('transactionId').notEmpty().withMessage('Transaction ID is required'),
  body('complainant').notEmpty().withMessage('Complainant is required'),
  body('respondent').notEmpty().withMessage('Respondent is required'),
  body('type').notEmpty().withMessage('Dispute type is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('amount').isNumeric().withMessage('Amount must be a number')
], checkValidation, async (req, res) => {
  try {
    const result = await arbitrationAI.createDispute(req.body);
    res.json(result);
  } catch (error) {
    logger.error('Error creating dispute:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Submit evidence
router.post('/arbitration/evidence', [
  body('disputeId').notEmpty().withMessage('Dispute ID is required'),
  body('submittedBy').notEmpty().withMessage('Submitter is required'),
  body('evidenceType').notEmpty().withMessage('Evidence type is required'),
  body('description').notEmpty().withMessage('Description is required')
], checkValidation, async (req, res) => {
  try {
    const result = await arbitrationAI.submitEvidence(req.body);
    res.json(result);
  } catch (error) {
    logger.error('Error submitting evidence:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get dispute status
router.get('/arbitration/disputes/:disputeId', async (req, res) => {
  try {
    const { disputeId } = req.params;
    // Implementation would fetch dispute details
    res.json({ success: true, disputeId });
  } catch (error) {
    logger.error('Error getting dispute status:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

module.exports = router;