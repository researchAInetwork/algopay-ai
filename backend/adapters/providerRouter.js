const YellowCardAdapter = require('./yellowcard');
const logger = require('../services/logger');

class ProviderRouter {
  constructor() {
    this.providers = {
      yellowcard: new YellowCardAdapter(),
      // circle: new CircleAdapter(),
      // sandbox: new SandboxAdapter()
    };
    
    this.defaultProvider = process.env.DEFAULT_PAYMENT_PROVIDER || 'yellowcard';
  }

  /**
   * Get provider instance
   * @param {string} providerName - Provider name
   * @returns {Object} Provider instance
   */
  getProvider(providerName = null) {
    const provider = providerName || this.defaultProvider;
    
    if (!this.providers[provider]) {
      logger.error(`Provider ${provider} not found`);
      throw new Error(`Provider ${provider} not supported`);
    }
    
    return this.providers[provider];
  }

  /**
   * Route collection initiation to appropriate provider
   * @param {Object} collectionData - Collection data
   * @param {string} provider - Provider name
   * @returns {Promise<Object>} Collection response
   */
  async initiateCollection(collectionData, provider = null) {
    try {
      const providerInstance = this.getProvider(provider);
      return await providerInstance.initiateCollection(collectionData);
    } catch (error) {
      logger.error('Provider router - initiate collection error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Route collection status check to appropriate provider
   * @param {string} collectionId - Collection ID
   * @param {string} provider - Provider name
   * @returns {Promise<Object>} Collection status
   */
  async getCollectionStatus(collectionId, provider = null) {
    try {
      const providerInstance = this.getProvider(provider);
      return await providerInstance.getCollectionStatus(collectionId);
    } catch (error) {
      logger.error('Provider router - get collection status error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Route disbursement initiation to appropriate provider
   * @param {Object} disbursementData - Disbursement data
   * @param {string} provider - Provider name
   * @returns {Promise<Object>} Disbursement response
   */
  async initiateDisbursement(disbursementData, provider = null) {
    try {
      const providerInstance = this.getProvider(provider);
      return await providerInstance.initiateDisbursement(disbursementData);
    } catch (error) {
      logger.error('Provider router - initiate disbursement error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Route disbursement status check to appropriate provider
   * @param {string} disbursementId - Disbursement ID
   * @param {string} provider - Provider name
   * @returns {Promise<Object>} Disbursement status
   */
  async getDisbursementStatus(disbursementId, provider = null) {
    try {
      const providerInstance = this.getProvider(provider);
      return await providerInstance.getDisbursementStatus(disbursementId);
    } catch (error) {
      logger.error('Provider router - get disbursement status error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Route exchange rates request to appropriate provider
   * @param {string} from - Source currency
   * @param {string} to - Target currency
   * @param {string} provider - Provider name
   * @returns {Promise<Object>} Exchange rates
   */
  async getExchangeRates(from = null, to = null, provider = null) {
    try {
      const providerInstance = this.getProvider(provider);
      return await providerInstance.getExchangeRates(from, to);
    } catch (error) {
      logger.error('Provider router - get exchange rates error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get list of available providers
   * @returns {Array} Available providers
   */
  getAvailableProviders() {
    return Object.keys(this.providers);
  }

  /**
   * Check if provider is available
   * @param {string} providerName - Provider name
   * @returns {boolean} Is provider available
   */
  isProviderAvailable(providerName) {
    return !!this.providers[providerName];
  }
}

module.exports = new ProviderRouter();