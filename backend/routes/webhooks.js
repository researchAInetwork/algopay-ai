const express = require('express');
const webhookHandler = require('../services/webhookHandler');
const logger = require('../services/logger');

const router = express.Router();

/**
 * POST /webhooks/yellowcard/collections
 * Handle Yellow Card collection webhooks
 */
router.post('/yellowcard/collections', async (req, res) => {
  try {
    const signature = req.headers['x-yellowcard-signature'];
    const payload = req.body;
    
    logger.info('Received Yellow Card collection webhook');
    
    const result = await webhookHandler.handleCollectionWebhook(payload, signature);
    
    if (result.success) {
      res.status(200).json({ message: 'Webhook processed successfully' });
    } else {
      res.status(400).json({ error: result.error });
    }
  } catch (error) {
    logger.error('Error processing collection webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /webhooks/yellowcard/disbursements
 * Handle Yellow Card disbursement webhooks
 */
router.post('/yellowcard/disbursements', async (req, res) => {
  try {
    const signature = req.headers['x-yellowcard-signature'];
    const payload = req.body;
    
    logger.info('Received Yellow Card disbursement webhook');
    
    const result = await webhookHandler.handleDisbursementWebhook(payload, signature);
    
    if (result.success) {
      res.status(200).json({ message: 'Webhook processed successfully' });
    } else {
      res.status(400).json({ error: result.error });
    }
  } catch (error) {
    logger.error('Error processing disbursement webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;