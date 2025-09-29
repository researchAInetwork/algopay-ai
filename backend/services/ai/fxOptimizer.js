const axios = require('axios');
const logger = require('../logger');
const db = require('../../config/database');

class FXOptimizer {
  constructor() {
    this.rateCache = new Map();
    this.routeCache = new Map();
    this.historicalData = [];
    this.mlModel = null;
    this.initializePredictiveModel();
  }

  /**
   * Initialize ML model for FX prediction
   */
  async initializePredictiveModel() {
    try {
      // Load historical FX data
      await this.loadHistoricalData();
      
      // Initialize simple ML model (in production, use TensorFlow.js or similar)
      this.mlModel = {
        weights: new Map(),
        bias: 0,
        trained: false
      };

      // Train model with historical data
      await this.trainModel();
      
      logger.info('FX Optimizer ML model initialized');
    } catch (error) {
      logger.error('Error initializing FX Optimizer:', error);
    }
  }

  /**
   * Load historical FX data
   */
  async loadHistoricalData() {
    try {
      const result = await db.query(
        `SELECT * FROM exchange_rates 
         WHERE created_at >= NOW() - INTERVAL '30 days' 
         ORDER BY created_at DESC`
      );

      this.historicalData = result.rows.map(row => ({
        pair: `${row.from_currency}/${row.to_currency}`,
        rate: parseFloat(row.rate),
        timestamp: row.created_at,
        provider: row.provider
      }));

      logger.info(`Loaded ${this.historicalData.length} historical FX data points`);
    } catch (error) {
      logger.error('Error loading historical FX data:', error);
    }
  }

  /**
   * Train simple ML model for rate prediction
   */
  async trainModel() {
    try {
      // Simple moving average and trend analysis
      const pairs = [...new Set(this.historicalData.map(d => d.pair))];
      
      for (const pair of pairs) {
        const pairData = this.historicalData
          .filter(d => d.pair === pair)
          .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        if (pairData.length >= 10) {
          const trend = this.calculateTrend(pairData);
          const volatility = this.calculateVolatility(pairData);
          
          this.mlModel.weights.set(pair, {
            trend,
            volatility,
            lastRate: pairData[pairData.length - 1].rate,
            confidence: Math.min(pairData.length / 100, 1)
          });
        }
      }

      this.mlModel.trained = true;
      logger.info('FX prediction model trained successfully');
    } catch (error) {
      logger.error('Error training FX model:', error);
    }
  }

  /**
   * Calculate trend from historical data
   */
  calculateTrend(data) {
    if (data.length < 2) return 0;
    
    const rates = data.map(d => d.rate);
    const n = rates.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = rates.reduce((a, b) => a + b, 0);
    const sumXY = rates.reduce((sum, rate, index) => sum + (rate * index), 0);
    const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6;
    
    return (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  }

  /**
   * Calculate volatility
   */
  calculateVolatility(data) {
    if (data.length < 2) return 0;
    
    const rates = data.map(d => d.rate);
    const mean = rates.reduce((a, b) => a + b, 0) / rates.length;
    const variance = rates.reduce((sum, rate) => sum + Math.pow(rate - mean, 2), 0) / rates.length;
    
    return Math.sqrt(variance);
  }

  /**
   * Predict optimal FX rate and timing
   */
  async predictOptimalRate(fromCurrency, toCurrency, amount, timeHorizon = '1h') {
    try {
      const pair = `${fromCurrency}/${toCurrency}`;
      const modelData = this.mlModel.weights.get(pair);
      
      if (!modelData || !this.mlModel.trained) {
        return await this.getCurrentBestRate(fromCurrency, toCurrency, amount);
      }

      // Predict future rate based on trend and volatility
      const timeMultiplier = this.getTimeMultiplier(timeHorizon);
      const predictedRate = modelData.lastRate + (modelData.trend * timeMultiplier);
      
      // Calculate confidence interval
      const confidenceInterval = modelData.volatility * Math.sqrt(timeMultiplier);
      
      // Get current rates from multiple providers
      const currentRates = await this.fetchRatesFromProviders(fromCurrency, toCurrency);
      
      return {
        success: true,
        prediction: {
          pair,
          currentBestRate: Math.max(...currentRates.map(r => r.rate)),
          predictedRate,
          confidence: modelData.confidence,
          confidenceInterval: {
            lower: predictedRate - confidenceInterval,
            upper: predictedRate + confidenceInterval
          },
          recommendation: this.generateRecommendation(currentRates, predictedRate, modelData),
          timeHorizon,
          amount,
          estimatedSavings: this.calculatePotentialSavings(currentRates, predictedRate, amount)
        }
      };
    } catch (error) {
      logger.error('Error predicting optimal rate:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get time multiplier for prediction
   */
  getTimeMultiplier(timeHorizon) {
    const multipliers = {
      '15m': 0.25,
      '30m': 0.5,
      '1h': 1,
      '2h': 2,
      '4h': 4,
      '1d': 24
    };
    return multipliers[timeHorizon] || 1;
  }

  /**
   * Fetch rates from multiple providers
   */
  async fetchRatesFromProviders(fromCurrency, toCurrency) {
    const providers = ['yellowcard', 'wise', 'remitly', 'worldremit'];
    const rates = [];

    for (const provider of providers) {
      try {
        // Mock provider rates - in production, call real APIs
        const rate = await this.fetchProviderRate(provider, fromCurrency, toCurrency);
        rates.push({
          provider,
          rate,
          fee: this.getProviderFee(provider),
          speed: this.getProviderSpeed(provider),
          timestamp: new Date()
        });
      } catch (error) {
        logger.warn(`Failed to fetch rate from ${provider}:`, error.message);
      }
    }

    return rates;
  }

  /**
   * Mock provider rate fetching
   */
  async fetchProviderRate(provider, fromCurrency, toCurrency) {
    // Mock implementation - replace with real provider APIs
    const baseRate = 1.2 + Math.random() * 0.1; // Mock rate
    const providerSpread = {
      yellowcard: 0.02,
      wise: 0.015,
      remitly: 0.025,
      worldremit: 0.03
    };
    
    return baseRate - (providerSpread[provider] || 0.02);
  }

  /**
   * Get provider fee structure
   */
  getProviderFee(provider) {
    const fees = {
      yellowcard: { fixed: 2.99, percentage: 0.01 },
      wise: { fixed: 1.50, percentage: 0.005 },
      remitly: { fixed: 3.99, percentage: 0.015 },
      worldremit: { fixed: 4.99, percentage: 0.02 }
    };
    return fees[provider] || { fixed: 2.99, percentage: 0.01 };
  }

  /**
   * Get provider speed
   */
  getProviderSpeed(provider) {
    const speeds = {
      yellowcard: 'instant',
      wise: '1-2 hours',
      remitly: '15 minutes',
      worldremit: '30 minutes'
    };
    return speeds[provider] || 'unknown';
  }

  /**
   * Generate recommendation
   */
  generateRecommendation(currentRates, predictedRate, modelData) {
    const bestCurrentRate = Math.max(...currentRates.map(r => r.rate));
    
    if (predictedRate > bestCurrentRate * 1.005) { // 0.5% improvement threshold
      return {
        action: 'wait',
        reason: `Rate expected to improve by ${((predictedRate / bestCurrentRate - 1) * 100).toFixed(2)}%`,
        confidence: modelData.confidence
      };
    } else if (predictedRate < bestCurrentRate * 0.995) {
      return {
        action: 'execute_now',
        reason: 'Rate expected to decline, execute immediately',
        confidence: modelData.confidence
      };
    } else {
      return {
        action: 'neutral',
        reason: 'Rate expected to remain stable',
        confidence: modelData.confidence
      };
    }
  }

  /**
   * Calculate potential savings
   */
  calculatePotentialSavings(currentRates, predictedRate, amount) {
    const bestCurrentRate = Math.max(...currentRates.map(r => r.rate));
    const currentAmount = amount * bestCurrentRate;
    const predictedAmount = amount * predictedRate;
    
    return {
      absolute: predictedAmount - currentAmount,
      percentage: ((predictedRate / bestCurrentRate - 1) * 100).toFixed(2)
    };
  }

  /**
   * Find optimal routing for transfer
   */
  async findOptimalRoute(fromCurrency, toCurrency, amount, priority = 'cost') {
    try {
      const routes = await this.generatePossibleRoutes(fromCurrency, toCurrency);
      const scoredRoutes = [];

      for (const route of routes) {
        const score = await this.scoreRoute(route, amount, priority);
        scoredRoutes.push({ ...route, score });
      }

      // Sort by score (higher is better)
      scoredRoutes.sort((a, b) => b.score - a.score);

      return {
        success: true,
        optimalRoute: scoredRoutes[0],
        alternatives: scoredRoutes.slice(1, 3),
        analysis: {
          totalRoutes: routes.length,
          priority,
          amount
        }
      };
    } catch (error) {
      logger.error('Error finding optimal route:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Generate possible transfer routes
   */
  async generatePossibleRoutes(fromCurrency, toCurrency) {
    const routes = [];
    
    // Direct route
    routes.push({
      type: 'direct',
      path: [fromCurrency, toCurrency],
      providers: await this.getProvidersForPair(fromCurrency, toCurrency)
    });

    // USD bridge routes
    if (fromCurrency !== 'USD' && toCurrency !== 'USD') {
      routes.push({
        type: 'usd_bridge',
        path: [fromCurrency, 'USD', toCurrency],
        providers: [
          ...(await this.getProvidersForPair(fromCurrency, 'USD')),
          ...(await this.getProvidersForPair('USD', toCurrency))
        ]
      });
    }

    // EUR bridge routes
    if (fromCurrency !== 'EUR' && toCurrency !== 'EUR') {
      routes.push({
        type: 'eur_bridge',
        path: [fromCurrency, 'EUR', toCurrency],
        providers: [
          ...(await this.getProvidersForPair(fromCurrency, 'EUR')),
          ...(await this.getProvidersForPair('EUR', toCurrency))
        ]
      });
    }

    return routes;
  }

  /**
   * Get providers for currency pair
   */
  async getProvidersForPair(fromCurrency, toCurrency) {
    // Mock implementation - in production, query provider capabilities
    return ['yellowcard', 'wise', 'remitly'];
  }

  /**
   * Score route based on priority
   */
  async scoreRoute(route, amount, priority) {
    try {
      let totalCost = 0;
      let totalTime = 0;
      let reliability = 100;

      // Calculate costs and times for each hop
      for (let i = 0; i < route.path.length - 1; i++) {
        const fromCur = route.path[i];
        const toCur = route.path[i + 1];
        
        const rates = await this.fetchRatesFromProviders(fromCur, toCur);
        const bestRate = rates.reduce((best, current) => 
          current.rate > best.rate ? current : best
        );

        totalCost += bestRate.fee.fixed + (amount * bestRate.fee.percentage);
        totalTime += this.getTimeInMinutes(bestRate.speed);
      }

      // Calculate score based on priority
      let score = 0;
      switch (priority) {
        case 'cost':
          score = Math.max(0, 100 - (totalCost / amount * 100));
          break;
        case 'speed':
          score = Math.max(0, 100 - (totalTime / 60)); // Penalize longer times
          break;
        case 'reliability':
          score = reliability;
          break;
        default:
          score = (100 - (totalCost / amount * 100)) * 0.5 + (100 - (totalTime / 60)) * 0.3 + reliability * 0.2;
      }

      return score;
    } catch (error) {
      logger.error('Error scoring route:', error);
      return 0;
    }
  }

  /**
   * Convert speed string to minutes
   */
  getTimeInMinutes(speed) {
    const timeMap = {
      'instant': 1,
      '15 minutes': 15,
      '30 minutes': 30,
      '1-2 hours': 90,
      '2-4 hours': 180,
      '1 day': 1440
    };
    return timeMap[speed] || 60;
  }

  /**
   * Get current best rate (fallback)
   */
  async getCurrentBestRate(fromCurrency, toCurrency, amount) {
    try {
      const rates = await this.fetchRatesFromProviders(fromCurrency, toCurrency);
      const bestRate = rates.reduce((best, current) => 
        current.rate > best.rate ? current : best
      );

      return {
        success: true,
        prediction: {
          pair: `${fromCurrency}/${toCurrency}`,
          currentBestRate: bestRate.rate,
          provider: bestRate.provider,
          amount,
          recommendation: {
            action: 'execute_now',
            reason: 'No prediction model available, using current best rate'
          }
        }
      };
    } catch (error) {
      logger.error('Error getting current best rate:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new FXOptimizer();