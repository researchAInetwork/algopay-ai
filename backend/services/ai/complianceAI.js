const axios = require('axios');
const logger = require('../logger');
const db = require('../../config/database');

class ComplianceAI {
  constructor() {
    this.ruleCache = new Map();
    this.lastUpdate = null;
    this.updateInterval = 3600000; // 1 hour
    this.initializeRuleUpdates();
  }

  /**
   * Initialize real-time compliance rule updates
   */
  initializeRuleUpdates() {
    // Start periodic rule updates
    setInterval(() => {
      this.updateGlobalRules();
    }, this.updateInterval);

    // Initial load
    this.updateGlobalRules();
  }

  /**
   * Update global KYC/AML rules from various regulatory sources
   */
  async updateGlobalRules() {
    try {
      logger.info('Updating global compliance rules...');

      // Simulate fetching from multiple regulatory APIs
      const sources = [
        { name: 'FATF', endpoint: '/fatf/rules' },
        { name: 'EU_AML', endpoint: '/eu/aml-directives' },
        { name: 'US_FINCEN', endpoint: '/us/fincen-rules' },
        { name: 'UK_FCA', endpoint: '/uk/fca-guidelines' }
      ];

      const updatedRules = [];

      for (const source of sources) {
        try {
          // In production, these would be real regulatory API calls
          const mockRules = await this.fetchMockRules(source.name);
          updatedRules.push(...mockRules);
        } catch (error) {
          logger.error(`Failed to fetch rules from ${source.name}:`, error);
        }
      }

      // Update rule cache
      for (const rule of updatedRules) {
        this.ruleCache.set(rule.id, rule);
      }

      // Store in database for persistence
      await this.persistRules(updatedRules);

      this.lastUpdate = new Date();
      logger.info(`Updated ${updatedRules.length} compliance rules`);

      return {
        success: true,
        rulesUpdated: updatedRules.length,
        lastUpdate: this.lastUpdate
      };
    } catch (error) {
      logger.error('Error updating compliance rules:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Mock regulatory rule fetching (replace with real APIs)
   */
  async fetchMockRules(source) {
    const mockRules = {
      FATF: [
        {
          id: 'fatf-001',
          source: 'FATF',
          type: 'kyc',
          rule: 'Enhanced due diligence for high-risk countries',
          countries: ['AF', 'IR', 'KP'],
          threshold: 1000,
          effective_date: new Date(),
          severity: 'high'
        }
      ],
      EU_AML: [
        {
          id: 'eu-aml-001',
          source: 'EU_AML',
          type: 'transaction_monitoring',
          rule: 'Report transactions above €10,000',
          threshold: 10000,
          currency: 'EUR',
          effective_date: new Date(),
          severity: 'medium'
        }
      ],
      US_FINCEN: [
        {
          id: 'fincen-001',
          source: 'US_FINCEN',
          type: 'suspicious_activity',
          rule: 'Monitor structuring patterns',
          threshold: 10000,
          currency: 'USD',
          effective_date: new Date(),
          severity: 'high'
        }
      ],
      UK_FCA: [
        {
          id: 'fca-001',
          source: 'UK_FCA',
          type: 'customer_screening',
          rule: 'PEP screening mandatory',
          threshold: 0,
          effective_date: new Date(),
          severity: 'critical'
        }
      ]
    };

    return mockRules[source] || [];
  }

  /**
   * Persist rules to database
   */
  async persistRules(rules) {
    try {
      for (const rule of rules) {
        await db.query(
          `INSERT INTO compliance_rules (rule_id, source, type, rule_text, threshold, currency, countries, severity, effective_date, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
           ON CONFLICT (rule_id) DO UPDATE SET
           rule_text = EXCLUDED.rule_text,
           threshold = EXCLUDED.threshold,
           severity = EXCLUDED.severity,
           updated_at = NOW()`,
          [
            rule.id,
            rule.source,
            rule.type,
            rule.rule,
            rule.threshold || 0,
            rule.currency || 'USD',
            JSON.stringify(rule.countries || []),
            rule.severity,
            rule.effective_date
          ]
        );
      }
    } catch (error) {
      logger.error('Error persisting compliance rules:', error);
      throw error;
    }
  }

  /**
   * Check transaction compliance
   */
  async checkTransactionCompliance(transactionData) {
    try {
      const {
        amount,
        currency,
        fromCountry,
        toCountry,
        customerData,
        transactionType
      } = transactionData;

      const violations = [];
      const warnings = [];

      // Check amount thresholds
      for (const [ruleId, rule] of this.ruleCache) {
        if (rule.type === 'transaction_monitoring' && amount >= rule.threshold) {
          if (rule.severity === 'critical') {
            violations.push({
              ruleId,
              message: `Transaction exceeds ${rule.source} threshold of ${rule.threshold} ${rule.currency}`,
              severity: rule.severity
            });
          } else {
            warnings.push({
              ruleId,
              message: `Transaction requires reporting: ${rule.rule}`,
              severity: rule.severity
            });
          }
        }

        // Check country restrictions
        if (rule.countries && (
          rule.countries.includes(fromCountry) || 
          rule.countries.includes(toCountry)
        )) {
          violations.push({
            ruleId,
            message: `Transaction involves high-risk country: ${rule.rule}`,
            severity: rule.severity
          });
        }
      }

      // PEP and sanctions screening
      const screeningResult = await this.screenCustomer(customerData);
      if (screeningResult.isPEP || screeningResult.isSanctioned) {
        violations.push({
          ruleId: 'screening-001',
          message: 'Customer flagged in PEP/Sanctions screening',
          severity: 'critical'
        });
      }

      const complianceScore = this.calculateComplianceScore(violations, warnings);

      return {
        success: true,
        compliant: violations.length === 0,
        score: complianceScore,
        violations,
        warnings,
        requiresManualReview: violations.some(v => v.severity === 'critical'),
        screeningResult
      };
    } catch (error) {
      logger.error('Error checking transaction compliance:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Screen customer against PEP and sanctions lists
   */
  async screenCustomer(customerData) {
    try {
      // Mock screening - in production, integrate with real screening APIs
      const { name, dateOfBirth, nationality } = customerData;
      
      // Simulate API calls to screening services
      const isPEP = await this.checkPEPList(name, nationality);
      const isSanctioned = await this.checkSanctionsList(name, dateOfBirth);

      return {
        isPEP,
        isSanctioned,
        screeningDate: new Date(),
        confidence: Math.random() * 100 // Mock confidence score
      };
    } catch (error) {
      logger.error('Error screening customer:', error);
      return { isPEP: false, isSanctioned: false, error: error.message };
    }
  }

  /**
   * Mock PEP list checking
   */
  async checkPEPList(name, nationality) {
    // Mock implementation - replace with real PEP screening API
    const mockPEPs = ['John Politician', 'Jane Minister', 'Bob Governor'];
    return mockPEPs.some(pep => name.toLowerCase().includes(pep.toLowerCase()));
  }

  /**
   * Mock sanctions list checking
   */
  async checkSanctionsList(name, dateOfBirth) {
    // Mock implementation - replace with real sanctions screening API
    const mockSanctioned = ['Evil Person', 'Bad Actor'];
    return mockSanctioned.some(sanctioned => name.toLowerCase().includes(sanctioned.toLowerCase()));
  }

  /**
   * Calculate compliance score
   */
  calculateComplianceScore(violations, warnings) {
    let score = 100;
    
    violations.forEach(violation => {
      switch (violation.severity) {
        case 'critical':
          score -= 30;
          break;
        case 'high':
          score -= 20;
          break;
        case 'medium':
          score -= 10;
          break;
        default:
          score -= 5;
      }
    });

    warnings.forEach(warning => {
      score -= 2;
    });

    return Math.max(0, score);
  }

  /**
   * Generate compliance report
   */
  async generateComplianceReport(startDate, endDate) {
    try {
      const report = await db.query(
        `SELECT 
          COUNT(*) as total_transactions,
          COUNT(CASE WHEN compliance_score < 70 THEN 1 END) as high_risk_transactions,
          COUNT(CASE WHEN requires_manual_review THEN 1 END) as manual_reviews,
          AVG(compliance_score) as avg_compliance_score
         FROM transaction_compliance_logs 
         WHERE created_at BETWEEN $1 AND $2`,
        [startDate, endDate]
      );

      return {
        success: true,
        data: report.rows[0],
        generatedAt: new Date()
      };
    } catch (error) {
      logger.error('Error generating compliance report:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new ComplianceAI();