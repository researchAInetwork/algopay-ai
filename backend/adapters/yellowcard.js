const axios = require('axios');
const logger = require('../services/logger');

class YellowCardAdapter {
  constructor() {
    this.baseURL = process.env.YELLOWCARD_API_URL || 'https://api.yellowcard.io/v1';
    this.apiKey = process.env.YELLOWCARD_API_KEY;
    this.secretKey = process.env.YELLOWCARD_SECRET_KEY;
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'X-YC-Version': '2023-11-01'
      }
    });

    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.info(`YellowCard API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('YellowCard API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        logger.info(`YellowCard API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        logger.error('YellowCard API Response Error:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Initiate a collection (deposit fiat into the app)
   * @param {Object} collectionData - Collection details
   * @returns {Promise<Object>} Collection response
   */
  async initiateCollection(collectionData) {
    try {
      const payload = {
        amount: collectionData.amount,
        currency: collectionData.currency,
        customer: {
          name: collectionData.customer.name,
          email: collectionData.customer.email,
          phone: collectionData.customer.phone
        },
        payment_method: collectionData.paymentMethod,
        reference: collectionData.reference,
        callback_url: `${process.env.BACKEND_URL}/webhooks/yellowcard/collections`,
        metadata: {
          user_id: collectionData.userId,
          wallet_address: collectionData.walletAddress
        }
      };

      const response = await this.client.post('/collections/initiate', payload);
      
      logger.info('Collection initiated successfully:', response.data.id);
      return {
        success: true,
        data: {
          id: response.data.id,
          status: response.data.status,
          amount: response.data.amount,
          currency: response.data.currency,
          payment_url: response.data.payment_url,
          reference: response.data.reference,
          expires_at: response.data.expires_at
        }
      };
    } catch (error) {
      logger.error('Failed to initiate collection:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to initiate collection'
      };
    }
  }

  /**
   * Get collection status
   * @param {string} collectionId - Collection ID
   * @returns {Promise<Object>} Collection status
   */
  async getCollectionStatus(collectionId) {
    try {
      const response = await this.client.get(`/collections/${collectionId}`);
      
      return {
        success: true,
        data: {
          id: response.data.id,
          status: response.data.status,
          amount: response.data.amount,
          currency: response.data.currency,
          reference: response.data.reference,
          created_at: response.data.created_at,
          updated_at: response.data.updated_at,
          metadata: response.data.metadata
        }
      };
    } catch (error) {
      logger.error('Failed to get collection status:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get collection status'
      };
    }
  }

  /**
   * Initiate a disbursement (payout to bank/mobile money)
   * @param {Object} disbursementData - Disbursement details
   * @returns {Promise<Object>} Disbursement response
   */
  async initiateDisbursement(disbursementData) {
    try {
      const payload = {
        amount: disbursementData.amount,
        currency: disbursementData.currency,
        recipient: {
          name: disbursementData.recipient.name,
          account_number: disbursementData.recipient.accountNumber,
          bank_code: disbursementData.recipient.bankCode,
          phone: disbursementData.recipient.phone
        },
        payment_method: disbursementData.paymentMethod,
        reference: disbursementData.reference,
        callback_url: `${process.env.BACKEND_URL}/webhooks/yellowcard/disbursements`,
        metadata: {
          user_id: disbursementData.userId,
          transaction_id: disbursementData.transactionId
        }
      };

      const response = await this.client.post('/disbursements/initiate', payload);
      
      logger.info('Disbursement initiated successfully:', response.data.id);
      return {
        success: true,
        data: {
          id: response.data.id,
          status: response.data.status,
          amount: response.data.amount,
          currency: response.data.currency,
          reference: response.data.reference,
          fee: response.data.fee,
          estimated_delivery: response.data.estimated_delivery
        }
      };
    } catch (error) {
      logger.error('Failed to initiate disbursement:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to initiate disbursement'
      };
    }
  }

  /**
   * Get disbursement status
   * @param {string} disbursementId - Disbursement ID
   * @returns {Promise<Object>} Disbursement status
   */
  async getDisbursementStatus(disbursementId) {
    try {
      const response = await this.client.get(`/disbursements/${disbursementId}`);
      
      return {
        success: true,
        data: {
          id: response.data.id,
          status: response.data.status,
          amount: response.data.amount,
          currency: response.data.currency,
          reference: response.data.reference,
          fee: response.data.fee,
          created_at: response.data.created_at,
          updated_at: response.data.updated_at,
          metadata: response.data.metadata
        }
      };
    } catch (error) {
      logger.error('Failed to get disbursement status:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get disbursement status'
      };
    }
  }

  /**
   * Get exchange rates
   * @param {string} from - Source currency
   * @param {string} to - Target currency
   * @returns {Promise<Object>} Exchange rates
   */
  async getExchangeRates(from = null, to = null) {
    try {
      let url = '/rates';
      const params = new URLSearchParams();
      
      if (from) params.append('from', from);
      if (to) params.append('to', to);
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await this.client.get(url);
      
      return {
        success: true,
        data: {
          rates: response.data.rates,
          timestamp: response.data.timestamp,
          base_currency: response.data.base_currency
        }
      };
    } catch (error) {
      logger.error('Failed to get exchange rates:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get exchange rates'
      };
    }
  }

  /**
   * Get supported countries and payment methods
   * @returns {Promise<Object>} Supported countries and methods
   */
  async getSupportedCountries() {
    try {
      const response = await this.client.get('/countries');
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logger.error('Failed to get supported countries:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to get supported countries'
      };
    }
  }

  /**
   * Validate webhook signature
   * @param {string} payload - Webhook payload
   * @param {string} signature - Webhook signature
   * @returns {boolean} Is signature valid
   */
  validateWebhookSignature(payload, signature) {
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', this.secretKey)
      .update(payload)
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }
}

module.exports = YellowCardAdapter;