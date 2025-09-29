const logger = require('./logger');
const providerRouter = require('../adapters/providerRouter');
const algorandService = require('./algorandService');
const db = require('../config/database');

class WebhookHandler {
  /**
   * Handle Yellow Card collection webhook
   * @param {Object} payload - Webhook payload
   * @param {string} signature - Webhook signature
   * @returns {Promise<Object>} Processing result
   */
  async handleCollectionWebhook(payload, signature) {
    try {
      // Validate webhook signature
      const yellowCardAdapter = providerRouter.getProvider('yellowcard');
      const isValidSignature = yellowCardAdapter.validateWebhookSignature(
        JSON.stringify(payload),
        signature
      );

      if (!isValidSignature) {
        logger.error('Invalid webhook signature for collection');
        return { success: false, error: 'Invalid signature' };
      }

      const { id, status, amount, currency, metadata } = payload;
      
      logger.info(`Processing collection webhook: ${id}, status: ${status}`);

      // Update collection status in database
      await db.query(
        'UPDATE collections SET status = $1, updated_at = NOW() WHERE external_id = $2',
        [status, id]
      );

      // If collection is successful, mint ASA tokens
      if (status === 'completed') {
        await this.handleSuccessfulCollection(payload);
      } else if (status === 'failed') {
        await this.handleFailedCollection(payload);
      }

      return { success: true };
    } catch (error) {
      logger.error('Error handling collection webhook:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle Yellow Card disbursement webhook
   * @param {Object} payload - Webhook payload
   * @param {string} signature - Webhook signature
   * @returns {Promise<Object>} Processing result
   */
  async handleDisbursementWebhook(payload, signature) {
    try {
      // Validate webhook signature
      const yellowCardAdapter = providerRouter.getProvider('yellowcard');
      const isValidSignature = yellowCardAdapter.validateWebhookSignature(
        JSON.stringify(payload),
        signature
      );

      if (!isValidSignature) {
        logger.error('Invalid webhook signature for disbursement');
        return { success: false, error: 'Invalid signature' };
      }

      const { id, status, amount, currency, metadata } = payload;
      
      logger.info(`Processing disbursement webhook: ${id}, status: ${status}`);

      // Update disbursement status in database
      await db.query(
        'UPDATE disbursements SET status = $1, updated_at = NOW() WHERE external_id = $2',
        [status, id]
      );

      // If disbursement is successful, burn ASA tokens
      if (status === 'completed') {
        await this.handleSuccessfulDisbursement(payload);
      } else if (status === 'failed') {
        await this.handleFailedDisbursement(payload);
      }

      return { success: true };
    } catch (error) {
      logger.error('Error handling disbursement webhook:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle successful collection - mint ASA tokens
   * @param {Object} payload - Collection payload
   */
  async handleSuccessfulCollection(payload) {
    try {
      const { amount, currency, metadata } = payload;
      const { user_id, wallet_address } = metadata;

      logger.info(`Minting ASA tokens for successful collection: ${amount} ${currency}`);

      // Convert fiat amount to USDC equivalent
      const usdcAmount = await this.convertToUSDC(amount, currency);

      // Mint ASA tokens to user's wallet
      const mintResult = await algorandService.mintTokens(wallet_address, usdcAmount);

      if (mintResult.success) {
        // Update user's balance in database
        await db.query(
          'UPDATE wallets SET balance = balance + $1, updated_at = NOW() WHERE user_id = $2',
          [usdcAmount, user_id]
        );

        // Record transaction
        await db.query(
          `INSERT INTO transactions (user_id, type, amount, currency, status, algorand_tx_id, created_at)
           VALUES ($1, 'deposit', $2, $3, 'completed', $4, NOW())`,
          [user_id, usdcAmount, 'USDC', mintResult.txId]
        );

        logger.info(`Successfully minted ${usdcAmount} USDC for user ${user_id}`);
      } else {
        logger.error('Failed to mint ASA tokens:', mintResult.error);
      }
    } catch (error) {
      logger.error('Error handling successful collection:', error);
    }
  }

  /**
   * Handle failed collection
   * @param {Object} payload - Collection payload
   */
  async handleFailedCollection(payload) {
    try {
      const { metadata } = payload;
      const { user_id } = metadata;

      logger.info(`Handling failed collection for user ${user_id}`);

      // Record failed transaction
      await db.query(
        `INSERT INTO transactions (user_id, type, amount, currency, status, created_at)
         VALUES ($1, 'deposit', $2, $3, 'failed', NOW())`,
        [user_id, payload.amount, payload.currency]
      );

      // TODO: Send notification to user about failed collection
    } catch (error) {
      logger.error('Error handling failed collection:', error);
    }
  }

  /**
   * Handle successful disbursement - burn ASA tokens
   * @param {Object} payload - Disbursement payload
   */
  async handleSuccessfulDisbursement(payload) {
    try {
      const { amount, currency, metadata } = payload;
      const { user_id, transaction_id } = metadata;

      logger.info(`Burning ASA tokens for successful disbursement: ${amount} ${currency}`);

      // Get user's wallet address
      const walletResult = await db.query(
        'SELECT address FROM wallets WHERE user_id = $1',
        [user_id]
      );

      if (walletResult.rows.length === 0) {
        throw new Error('User wallet not found');
      }

      const walletAddress = walletResult.rows[0].address;

      // Convert fiat amount to USDC equivalent
      const usdcAmount = await this.convertToUSDC(amount, currency);

      // Burn ASA tokens from user's wallet
      const burnResult = await algorandService.burnTokens(walletAddress, usdcAmount);

      if (burnResult.success) {
        // Update user's balance in database
        await db.query(
          'UPDATE wallets SET balance = balance - $1, updated_at = NOW() WHERE user_id = $2',
          [usdcAmount, user_id]
        );

        // Update transaction status
        await db.query(
          'UPDATE transactions SET status = $1, algorand_tx_id = $2, updated_at = NOW() WHERE id = $3',
          ['completed', burnResult.txId, transaction_id]
        );

        logger.info(`Successfully burned ${usdcAmount} USDC for user ${user_id}`);
      } else {
        logger.error('Failed to burn ASA tokens:', burnResult.error);
      }
    } catch (error) {
      logger.error('Error handling successful disbursement:', error);
    }
  }

  /**
   * Handle failed disbursement
   * @param {Object} payload - Disbursement payload
   */
  async handleFailedDisbursement(payload) {
    try {
      const { metadata } = payload;
      const { user_id, transaction_id } = metadata;

      logger.info(`Handling failed disbursement for user ${user_id}`);

      // Update transaction status
      await db.query(
        'UPDATE transactions SET status = $1, updated_at = NOW() WHERE id = $2',
        ['failed', transaction_id]
      );

      // TODO: Send notification to user about failed disbursement
    } catch (error) {
      logger.error('Error handling failed disbursement:', error);
    }
  }

  /**
   * Convert fiat amount to USDC equivalent
   * @param {number} amount - Fiat amount
   * @param {string} currency - Fiat currency
   * @returns {Promise<number>} USDC amount
   */
  async convertToUSDC(amount, currency) {
    try {
      if (currency === 'USD') {
        return amount;
      }

      // Get exchange rate from provider
      const ratesResult = await providerRouter.getExchangeRates(currency, 'USD');
      
      if (!ratesResult.success) {
        throw new Error('Failed to get exchange rate');
      }

      const rate = ratesResult.data.rates.find(r => r.from === currency && r.to === 'USD');
      
      if (!rate) {
        throw new Error(`Exchange rate not found for ${currency} to USD`);
      }

      return amount * rate.rate;
    } catch (error) {
      logger.error('Error converting to USDC:', error);
      throw error;
    }
  }
}

module.exports = new WebhookHandler();