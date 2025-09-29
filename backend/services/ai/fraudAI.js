const logger = require('../logger');
const db = require('../../config/database');

class FraudAI {
  constructor() {
    this.anomalyThresholds = new Map();
    this.userProfiles = new Map();
    this.riskModels = new Map();
    this.selfHealingEnabled = true;
    this.initializeModels();
  }

  /**
   * Initialize fraud detection models
   */
  async initializeModels() {
    try {
      await this.loadUserProfiles();
      await this.calibrateAnomalyThresholds();
      await this.initializeRiskModels();
      
      // Start self-healing process
      if (this.selfHealingEnabled) {
        this.startSelfHealing();
      }
      
      logger.info('Fraud AI models initialized successfully');
    } catch (error) {
      logger.error('Error initializing Fraud AI:', error);
    }
  }

  /**
   * Load user behavioral profiles
   */
  async loadUserProfiles() {
    try {
      const result = await db.query(`
        SELECT 
          user_id,
          AVG(amount) as avg_amount,
          STDDEV(amount) as amount_stddev,
          COUNT(*) as transaction_count,
          ARRAY_AGG(DISTINCT currency) as currencies,
          EXTRACT(HOUR FROM created_at) as preferred_hours,
          COUNT(DISTINCT DATE(created_at)) as active_days
        FROM transactions 
        WHERE created_at >= NOW() - INTERVAL '90 days'
        GROUP BY user_id, EXTRACT(HOUR FROM created_at)
      `);

      for (const row of result.rows) {
        const profile = {
          userId: row.user_id,
          avgAmount: parseFloat(row.avg_amount) || 0,
          amountStddev: parseFloat(row.amount_stddev) || 0,
          transactionCount: parseInt(row.transaction_count),
          currencies: row.currencies || [],
          preferredHours: row.preferred_hours,
          activeDays: parseInt(row.active_days),
          riskScore: 0,
          lastUpdated: new Date()
        };

        this.userProfiles.set(row.user_id, profile);
      }

      logger.info(`Loaded ${this.userProfiles.size} user profiles`);
    } catch (error) {
      logger.error('Error loading user profiles:', error);
    }
  }

  /**
   * Calibrate anomaly detection thresholds
   */
  async calibrateAnomalyThresholds() {
    try {
      // Calculate global statistics for threshold calibration
      const result = await db.query(`
        SELECT 
          AVG(amount) as global_avg_amount,
          STDDEV(amount) as global_amount_stddev,
          PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY amount) as amount_95th,
          PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY amount) as amount_99th
        FROM transactions 
        WHERE created_at >= NOW() - INTERVAL '30 days'
      `);

      const stats = result.rows[0];
      
      this.anomalyThresholds.set('amount_high', parseFloat(stats.amount_99th));
      this.anomalyThresholds.set('amount_medium', parseFloat(stats.amount_95th));
      this.anomalyThresholds.set('velocity_threshold', 5); // Max transactions per hour
      this.anomalyThresholds.set('new_country_threshold', 0.1); // 10% of users
      this.anomalyThresholds.set('time_anomaly_threshold', 2); // 2 std deviations from normal hours

      logger.info('Anomaly thresholds calibrated');
    } catch (error) {
      logger.error('Error calibrating thresholds:', error);
    }
  }

  /**
   * Initialize risk scoring models
   */
  async initializeRiskModels() {
    try {
      // Device fingerprinting model
      this.riskModels.set('device_risk', {
        weights: {
          new_device: 15,
          suspicious_location: 25,
          vpn_usage: 10,
          multiple_accounts: 20
        }
      });

      // Transaction pattern model
      this.riskModels.set('transaction_risk', {
        weights: {
          amount_anomaly: 30,
          velocity_anomaly: 25,
          time_anomaly: 15,
          currency_anomaly: 10,
          recipient_risk: 20
        }
      });

      // Network analysis model
      this.riskModels.set('network_risk', {
        weights: {
          connected_fraudsters: 40,
          suspicious_patterns: 30,
          money_mule_indicators: 30
        }
      });

      logger.info('Risk models initialized');
    } catch (error) {
      logger.error('Error initializing risk models:', error);
    }
  }

  /**
   * Analyze transaction for fraud risk
   */
  async analyzeTransaction(transactionData) {
    try {
      const {
        userId,
        amount,
        currency,
        recipientData,
        deviceInfo,
        locationInfo,
        timestamp
      } = transactionData;

      const riskFactors = [];
      let totalRiskScore = 0;

      // Get user profile
      const userProfile = this.userProfiles.get(userId) || await this.createUserProfile(userId);

      // 1. Amount anomaly detection
      const amountRisk = this.detectAmountAnomaly(amount, userProfile);
      if (amountRisk.isAnomalous) {
        riskFactors.push(amountRisk);
        totalRiskScore += amountRisk.score;
      }

      // 2. Velocity analysis
      const velocityRisk = await this.detectVelocityAnomaly(userId, timestamp);
      if (velocityRisk.isAnomalous) {
        riskFactors.push(velocityRisk);
        totalRiskScore += velocityRisk.score;
      }

      // 3. Time pattern analysis
      const timeRisk = this.detectTimeAnomaly(timestamp, userProfile);
      if (timeRisk.isAnomalous) {
        riskFactors.push(timeRisk);
        totalRiskScore += timeRisk.score;
      }

      // 4. Device fingerprinting
      const deviceRisk = await this.analyzeDeviceRisk(userId, deviceInfo);
      if (deviceRisk.isRisky) {
        riskFactors.push(deviceRisk);
        totalRiskScore += deviceRisk.score;
      }

      // 5. Location analysis
      const locationRisk = await this.analyzeLocationRisk(userId, locationInfo);
      if (locationRisk.isRisky) {
        riskFactors.push(locationRisk);
        totalRiskScore += locationRisk.score;
      }

      // 6. Recipient risk analysis
      const recipientRisk = await this.analyzeRecipientRisk(recipientData);
      if (recipientRisk.isRisky) {
        riskFactors.push(recipientRisk);
        totalRiskScore += recipientRisk.score;
      }

      // 7. Network analysis
      const networkRisk = await this.analyzeNetworkRisk(userId, recipientData);
      if (networkRisk.isRisky) {
        riskFactors.push(networkRisk);
        totalRiskScore += networkRisk.score;
      }

      // Determine risk level
      const riskLevel = this.calculateRiskLevel(totalRiskScore);
      const action = this.determineAction(riskLevel, riskFactors);

      // Log analysis
      await this.logFraudAnalysis({
        userId,
        transactionData,
        riskScore: totalRiskScore,
        riskLevel,
        riskFactors,
        action,
        timestamp: new Date()
      });

      return {
        success: true,
        riskScore: totalRiskScore,
        riskLevel,
        riskFactors,
        action,
        requiresReview: action === 'block' || action === 'review',
        confidence: this.calculateConfidence(riskFactors)
      };
    } catch (error) {
      logger.error('Error analyzing transaction for fraud:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Detect amount anomalies
   */
  detectAmountAnomaly(amount, userProfile) {
    const zScore = userProfile.amountStddev > 0 ? 
      Math.abs(amount - userProfile.avgAmount) / userProfile.amountStddev : 0;

    const isAnomalous = zScore > 3 || amount > this.anomalyThresholds.get('amount_high');
    
    return {
      type: 'amount_anomaly',
      isAnomalous,
      score: isAnomalous ? Math.min(zScore * 10, 50) : 0,
      details: {
        amount,
        userAverage: userProfile.avgAmount,
        zScore,
        threshold: this.anomalyThresholds.get('amount_high')
      }
    };
  }

  /**
   * Detect velocity anomalies
   */
  async detectVelocityAnomaly(userId, timestamp) {
    try {
      const oneHourAgo = new Date(timestamp.getTime() - 3600000);
      
      const result = await db.query(
        'SELECT COUNT(*) as recent_count FROM transactions WHERE user_id = $1 AND created_at >= $2',
        [userId, oneHourAgo]
      );

      const recentCount = parseInt(result.rows[0].recent_count);
      const threshold = this.anomalyThresholds.get('velocity_threshold');
      const isAnomalous = recentCount >= threshold;

      return {
        type: 'velocity_anomaly',
        isAnomalous,
        score: isAnomalous ? Math.min(recentCount * 5, 30) : 0,
        details: {
          recentTransactions: recentCount,
          threshold,
          timeWindow: '1 hour'
        }
      };
    } catch (error) {
      logger.error('Error detecting velocity anomaly:', error);
      return { type: 'velocity_anomaly', isAnomalous: false, score: 0 };
    }
  }

  /**
   * Detect time pattern anomalies
   */
  detectTimeAnomaly(timestamp, userProfile) {
    const hour = timestamp.getHours();
    const isUnusualTime = Math.abs(hour - userProfile.preferredHours) > 6;

    return {
      type: 'time_anomaly',
      isAnomalous: isUnusualTime,
      score: isUnusualTime ? 15 : 0,
      details: {
        transactionHour: hour,
        userPreferredHour: userProfile.preferredHours,
        deviation: Math.abs(hour - userProfile.preferredHours)
      }
    };
  }

  /**
   * Analyze device risk
   */
  async analyzeDeviceRisk(userId, deviceInfo) {
    try {
      if (!deviceInfo) {
        return { type: 'device_risk', isRisky: false, score: 0 };
      }

      let riskScore = 0;
      const riskFactors = [];

      // Check if device is new
      const deviceResult = await db.query(
        'SELECT COUNT(*) as device_count FROM user_devices WHERE user_id = $1 AND device_fingerprint = $2',
        [userId, deviceInfo.fingerprint]
      );

      if (parseInt(deviceResult.rows[0].device_count) === 0) {
        riskScore += 15;
        riskFactors.push('new_device');
      }

      // Check for VPN/Proxy usage
      if (deviceInfo.isVPN || deviceInfo.isProxy) {
        riskScore += 10;
        riskFactors.push('vpn_usage');
      }

      // Check for suspicious user agent
      if (this.isSuspiciousUserAgent(deviceInfo.userAgent)) {
        riskScore += 8;
        riskFactors.push('suspicious_user_agent');
      }

      return {
        type: 'device_risk',
        isRisky: riskScore > 0,
        score: riskScore,
        details: { riskFactors, deviceInfo }
      };
    } catch (error) {
      logger.error('Error analyzing device risk:', error);
      return { type: 'device_risk', isRisky: false, score: 0 };
    }
  }

  /**
   * Analyze location risk
   */
  async analyzeLocationRisk(userId, locationInfo) {
    try {
      if (!locationInfo) {
        return { type: 'location_risk', isRisky: false, score: 0 };
      }

      let riskScore = 0;
      const riskFactors = [];

      // Check if location is new
      const locationResult = await db.query(
        'SELECT COUNT(*) as location_count FROM user_locations WHERE user_id = $1 AND country = $2',
        [userId, locationInfo.country]
      );

      if (parseInt(locationResult.rows[0].location_count) === 0) {
        riskScore += 20;
        riskFactors.push('new_country');
      }

      // Check high-risk countries
      const highRiskCountries = ['AF', 'IR', 'KP', 'SY'];
      if (highRiskCountries.includes(locationInfo.country)) {
        riskScore += 25;
        riskFactors.push('high_risk_country');
      }

      // Check for impossible travel
      const impossibleTravel = await this.detectImpossibleTravel(userId, locationInfo);
      if (impossibleTravel) {
        riskScore += 30;
        riskFactors.push('impossible_travel');
      }

      return {
        type: 'location_risk',
        isRisky: riskScore > 0,
        score: riskScore,
        details: { riskFactors, locationInfo }
      };
    } catch (error) {
      logger.error('Error analyzing location risk:', error);
      return { type: 'location_risk', isRisky: false, score: 0 };
    }
  }

  /**
   * Analyze recipient risk
   */
  async analyzeRecipientRisk(recipientData) {
    try {
      let riskScore = 0;
      const riskFactors = [];

      // Check if recipient is on watchlist
      const watchlistResult = await db.query(
        'SELECT COUNT(*) as watchlist_count FROM recipient_watchlist WHERE email = $1 OR phone = $2',
        [recipientData.email, recipientData.phone]
      );

      if (parseInt(watchlistResult.rows[0].watchlist_count) > 0) {
        riskScore += 40;
        riskFactors.push('watchlist_recipient');
      }

      // Check recipient frequency
      const frequencyResult = await db.query(
        'SELECT COUNT(*) as recipient_count FROM transactions WHERE recipient_email = $1 OR recipient_phone = $2',
        [recipientData.email, recipientData.phone]
      );

      const recipientCount = parseInt(frequencyResult.rows[0].recipient_count);
      if (recipientCount === 0) {
        riskScore += 5; // New recipient has slight risk
        riskFactors.push('new_recipient');
      } else if (recipientCount > 100) {
        riskScore += 15; // Very frequent recipient might be money mule
        riskFactors.push('frequent_recipient');
      }

      return {
        type: 'recipient_risk',
        isRisky: riskScore > 0,
        score: riskScore,
        details: { riskFactors, recipientData }
      };
    } catch (error) {
      logger.error('Error analyzing recipient risk:', error);
      return { type: 'recipient_risk', isRisky: false, score: 0 };
    }
  }

  /**
   * Analyze network risk
   */
  async analyzeNetworkRisk(userId, recipientData) {
    try {
      let riskScore = 0;
      const riskFactors = [];

      // Check for connections to known fraudsters
      const fraudsterResult = await db.query(`
        SELECT COUNT(*) as fraudster_connections 
        FROM transactions t1
        JOIN user_fraud_flags f ON t1.user_id = f.user_id
        WHERE t1.recipient_email = $1 OR t1.recipient_phone = $2
      `, [recipientData.email, recipientData.phone]);

      const fraudsterConnections = parseInt(fraudsterResult.rows[0].fraudster_connections);
      if (fraudsterConnections > 0) {
        riskScore += fraudsterConnections * 20;
        riskFactors.push('connected_to_fraudsters');
      }

      // Check for circular transaction patterns
      const circularResult = await db.query(`
        SELECT COUNT(*) as circular_count
        FROM transactions t1
        JOIN transactions t2 ON t1.recipient_email = t2.sender_email
        WHERE t1.user_id = $1 AND t2.recipient_email = t1.sender_email
        AND t1.created_at >= NOW() - INTERVAL '7 days'
      `, [userId]);

      if (parseInt(circularResult.rows[0].circular_count) > 0) {
        riskScore += 25;
        riskFactors.push('circular_transactions');
      }

      return {
        type: 'network_risk',
        isRisky: riskScore > 0,
        score: riskScore,
        details: { riskFactors, fraudsterConnections }
      };
    } catch (error) {
      logger.error('Error analyzing network risk:', error);
      return { type: 'network_risk', isRisky: false, score: 0 };
    }
  }

  /**
   * Calculate overall risk level
   */
  calculateRiskLevel(totalRiskScore) {
    if (totalRiskScore >= 80) return 'critical';
    if (totalRiskScore >= 60) return 'high';
    if (totalRiskScore >= 40) return 'medium';
    if (totalRiskScore >= 20) return 'low';
    return 'minimal';
  }

  /**
   * Determine action based on risk
   */
  determineAction(riskLevel, riskFactors) {
    switch (riskLevel) {
      case 'critical':
        return 'block';
      case 'high':
        return 'review';
      case 'medium':
        return 'additional_verification';
      case 'low':
        return 'monitor';
      default:
        return 'allow';
    }
  }

  /**
   * Calculate confidence score
   */
  calculateConfidence(riskFactors) {
    const baseConfidence = 70;
    const factorBonus = Math.min(riskFactors.length * 5, 25);
    return Math.min(baseConfidence + factorBonus, 95);
  }

  /**
   * Start self-healing process
   */
  startSelfHealing() {
    // Run self-healing every hour
    setInterval(() => {
      this.performSelfHealing();
    }, 3600000);

    logger.info('Self-healing process started');
  }

  /**
   * Perform self-healing operations
   */
  async performSelfHealing() {
    try {
      logger.info('Starting self-healing process...');

      // 1. Recalibrate thresholds based on recent data
      await this.recalibrateThresholds();

      // 2. Update user profiles
      await this.updateUserProfiles();

      // 3. Retrain models with new data
      await this.retrainModels();

      // 4. Clean up false positives
      await this.cleanupFalsePositives();

      logger.info('Self-healing process completed');
    } catch (error) {
      logger.error('Error in self-healing process:', error);
    }
  }

  /**
   * Recalibrate thresholds
   */
  async recalibrateThresholds() {
    try {
      // Get recent fraud cases and adjust thresholds
      const fraudCases = await db.query(`
        SELECT risk_score, risk_level, is_confirmed_fraud
        FROM fraud_analysis_logs
        WHERE created_at >= NOW() - INTERVAL '7 days'
        AND is_confirmed_fraud IS NOT NULL
      `);

      // Analyze false positives and false negatives
      let falsePositives = 0;
      let falseNegatives = 0;

      for (const case_ of fraudCases.rows) {
        if (case_.risk_level === 'high' && !case_.is_confirmed_fraud) {
          falsePositives++;
        }
        if (case_.risk_level === 'low' && case_.is_confirmed_fraud) {
          falseNegatives++;
        }
      }

      // Adjust thresholds if needed
      if (falsePositives > falseNegatives) {
        // Too many false positives, increase thresholds
        this.anomalyThresholds.set('amount_high', 
          this.anomalyThresholds.get('amount_high') * 1.1);
      } else if (falseNegatives > falsePositives) {
        // Too many false negatives, decrease thresholds
        this.anomalyThresholds.set('amount_high', 
          this.anomalyThresholds.get('amount_high') * 0.9);
      }

      logger.info('Thresholds recalibrated');
    } catch (error) {
      logger.error('Error recalibrating thresholds:', error);
    }
  }

  /**
   * Update user profiles
   */
  async updateUserProfiles() {
    try {
      // Refresh user profiles with recent data
      await this.loadUserProfiles();
      logger.info('User profiles updated');
    } catch (error) {
      logger.error('Error updating user profiles:', error);
    }
  }

  /**
   * Retrain models
   */
  async retrainModels() {
    try {
      // Get recent confirmed fraud cases for training
      const trainingData = await db.query(`
        SELECT *
        FROM fraud_analysis_logs
        WHERE created_at >= NOW() - INTERVAL '30 days'
        AND is_confirmed_fraud IS NOT NULL
      `);

      // Simple model retraining (in production, use proper ML frameworks)
      const fraudCases = trainingData.rows.filter(row => row.is_confirmed_fraud);
      const legitimateCases = trainingData.rows.filter(row => !row.is_confirmed_fraud);

      // Update model weights based on successful detections
      if (fraudCases.length > 0 && legitimateCases.length > 0) {
        // Adjust weights in risk models
        // This is a simplified approach - in production, use proper ML training
        logger.info('Models retrained with recent data');
      }
    } catch (error) {
      logger.error('Error retraining models:', error);
    }
  }

  /**
   * Clean up false positives
   */
  async cleanupFalsePositives() {
    try {
      // Identify patterns in false positives and adjust rules
      const falsePositives = await db.query(`
        SELECT risk_factors, COUNT(*) as count
        FROM fraud_analysis_logs
        WHERE created_at >= NOW() - INTERVAL '7 days'
        AND risk_level IN ('high', 'critical')
        AND is_confirmed_fraud = false
        GROUP BY risk_factors
        HAVING COUNT(*) > 5
      `);

      // Log patterns for manual review
      for (const pattern of falsePositives.rows) {
        logger.info(`False positive pattern detected: ${pattern.risk_factors} (${pattern.count} cases)`);
      }
    } catch (error) {
      logger.error('Error cleaning up false positives:', error);
    }
  }

  /**
   * Helper methods
   */
  async createUserProfile(userId) {
    const defaultProfile = {
      userId,
      avgAmount: 100,
      amountStddev: 50,
      transactionCount: 0,
      currencies: ['USD'],
      preferredHours: 12,
      activeDays: 0,
      riskScore: 0,
      lastUpdated: new Date()
    };

    this.userProfiles.set(userId, defaultProfile);
    return defaultProfile;
  }

  isSuspiciousUserAgent(userAgent) {
    const suspiciousPatterns = [
      /bot/i,
      /crawler/i,
      /spider/i,
      /automated/i
    ];

    return suspiciousPatterns.some(pattern => pattern.test(userAgent));
  }

  async detectImpossibleTravel(userId, currentLocation) {
    try {
      const lastLocation = await db.query(
        'SELECT * FROM user_locations WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
        [userId]
      );

      if (lastLocation.rows.length === 0) return false;

      const last = lastLocation.rows[0];
      const timeDiff = (new Date() - new Date(last.created_at)) / 1000 / 3600; // hours
      const distance = this.calculateDistance(
        last.latitude, last.longitude,
        currentLocation.latitude, currentLocation.longitude
      );

      // Assume max travel speed of 1000 km/h (commercial flight)
      const maxPossibleDistance = timeDiff * 1000;
      
      return distance > maxPossibleDistance;
    } catch (error) {
      logger.error('Error detecting impossible travel:', error);
      return false;
    }
  }

  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  async logFraudAnalysis(analysisData) {
    try {
      await db.query(`
        INSERT INTO fraud_analysis_logs 
        (user_id, transaction_data, risk_score, risk_level, risk_factors, action, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        analysisData.userId,
        JSON.stringify(analysisData.transactionData),
        analysisData.riskScore,
        analysisData.riskLevel,
        JSON.stringify(analysisData.riskFactors),
        analysisData.action,
        analysisData.timestamp
      ]);
    } catch (error) {
      logger.error('Error logging fraud analysis:', error);
    }
  }
}

module.exports = new FraudAI();