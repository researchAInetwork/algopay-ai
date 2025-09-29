const express = require('express');
const { body, validationResult } = require('express-validator');
const providerRouter = require('../adapters/providerRouter');
const algorandService = require('../services/algorandService');
const logger = require('../services/logger');
const db = require('../config/database');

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
 * POST /api/deposit
 * Initiate a fiat deposit
 */
router.post('/deposit', [
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('currency').isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters'),
  body('paymentMethod').notEmpty().withMessage('Payment method is required'),
  body('customer.name').notEmpty().withMessage('Customer name is required'),
  body('customer.email').isEmail().withMessage('Valid email is required'),
  body('customer.phone').notEmpty().withMessage('Phone number is required')
], checkValidation, async (req, res) => {
  try {
    const { amount, currency, paymentMethod, customer } = req.body;
    const userId = req.user.id; // Assuming auth middleware sets req.user
    
    // Get user's wallet address
    const walletResult = await db.query(
      'SELECT address FROM wallets WHERE user_id = $1',
      [userId]
    );
    
    if (walletResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User wallet not found'
      });
    }
    
    const walletAddress = walletResult.rows[0].address;
    
    // Generate unique reference
    const reference = `DEP_${userId}_${Date.now()}`;
    
    const collectionData = {
      amount,
      currency,
      paymentMethod,
      customer,
      reference,
      userId,
      walletAddress
    };
    
    // Initiate collection through provider router
    const result = await providerRouter.initiateCollection(collectionData);
    
    if (result.success) {
      // Store collection in database
      await db.query(
        `INSERT INTO collections (user_id, external_id, amount, currency, status, reference, payment_method, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [userId, result.data.id, amount, currency, 'pending', reference, paymentMethod]
      );
      
      logger.info(`Deposit initiated for user ${userId}: ${amount} ${currency}`);
    }
    
    res.json(result);
  } catch (error) {
    logger.error('Error initiating deposit:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /api/deposit/:id
 * Get deposit status
 */
router.get('/deposit/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    // Get collection from database
    const collectionResult = await db.query(
      'SELECT * FROM collections WHERE external_id = $1 AND user_id = $2',
      [id, userId]
    );
    
    if (collectionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Collection not found'
      });
    }
    
    // Get status from provider
    const result = await providerRouter.getCollectionStatus(id);
    
    res.json(result);
  } catch (error) {
    logger.error('Error getting deposit status:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * POST /api/payout
 * Initiate a payout
 */
router.post('/payout', [
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('currency').isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters'),
  body('paymentMethod').notEmpty().withMessage('Payment method is required'),
  body('recipient.name').notEmpty().withMessage('Recipient name is required'),
  body('recipient.accountNumber').notEmpty().withMessage('Account number is required')
], checkValidation, async (req, res) => {
  try {
    const { amount, currency, paymentMethod, recipient } = req.body;
    const userId = req.user.id;
    
    // Check user's balance
    const walletResult = await db.query(
      'SELECT balance FROM wallets WHERE user_id = $1',
      [userId]
    );
    
    if (walletResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User wallet not found'
      });
    }
    
    const balance = walletResult.rows[0].balance;
    
    if (balance < amount) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient balance'
      });
    }
    
    // Generate unique reference
    const reference = `PAY_${userId}_${Date.now()}`;
    
    // Create transaction record
    const transactionResult = await db.query(
      `INSERT INTO transactions (user_id, type, amount, currency, status, reference, created_at)
       VALUES ($1, 'withdrawal', $2, $3, 'pending', $4, NOW()) RETURNING id`,
      [userId, amount, currency, reference]
    );
    
    const transactionId = transactionResult.rows[0].id;
    
    const disbursementData = {
      amount,
      currency,
      paymentMethod,
      recipient,
      reference,
      userId,
      transactionId
    };
    
    // Initiate disbursement through provider router
    const result = await providerRouter.initiateDisbursement(disbursementData);
    
    if (result.success) {
      // Store disbursement in database
      await db.query(
        `INSERT INTO disbursements (user_id, transaction_id, external_id, amount, currency, status, reference, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [userId, transactionId, result.data.id, amount, currency, 'pending', reference]
      );
      
      logger.info(`Payout initiated for user ${userId}: ${amount} ${currency}`);
    }
    
    res.json(result);
  } catch (error) {
    logger.error('Error initiating payout:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /api/payout/:id
 * Get payout status
 */
router.get('/payout/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    // Get disbursement from database
    const disbursementResult = await db.query(
      'SELECT * FROM disbursements WHERE external_id = $1 AND user_id = $2',
      [id, userId]
    );
    
    if (disbursementResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Disbursement not found'
      });
    }
    
    // Get status from provider
    const result = await providerRouter.getDisbursementStatus(id);
    
    res.json(result);
  } catch (error) {
    logger.error('Error getting payout status:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /api/rates
 * Get exchange rates
 */
router.get('/rates', async (req, res) => {
  try {
    const { from, to } = req.query;
    
    const result = await providerRouter.getExchangeRates(from, to);
    
    res.json(result);
  } catch (error) {
    logger.error('Error getting exchange rates:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /api/wallet/balance
 * Get wallet balance
 */
router.get('/wallet/balance', async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get wallet address from database
    const walletResult = await db.query(
      'SELECT address, balance FROM wallets WHERE user_id = $1',
      [userId]
    );
    
    if (walletResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Wallet not found'
      });
    }
    
    const { address, balance } = walletResult.rows[0];
    
    // Get Algorand balance
    const algorandBalance = await algorandService.getWalletBalance(address);
    
    res.json({
      success: true,
      data: {
        address,
        databaseBalance: balance,
        algorandBalance: algorandBalance.success ? algorandBalance.data : null
      }
    });
  } catch (error) {
    logger.error('Error getting wallet balance:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /api/transactions
 * Get user transaction history
 */
router.get('/transactions', async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 50, offset = 0 } = req.query;
    
    const result = await db.query(
      `SELECT * FROM transactions 
       WHERE user_id = $1 
       ORDER BY created_at DESC 
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    
    res.json({
      success: true,
      data: {
        transactions: result.rows,
        total: result.rows.length
      }
    });
  } catch (error) {
    logger.error('Error getting transactions:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

module.exports = router;