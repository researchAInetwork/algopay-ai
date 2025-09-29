-- AI-specific database schema extensions

-- Compliance Rules Table
CREATE TABLE IF NOT EXISTS compliance_rules (
    id SERIAL PRIMARY KEY,
    rule_id VARCHAR(100) UNIQUE NOT NULL,
    source VARCHAR(50) NOT NULL,
    type VARCHAR(50) NOT NULL,
    rule_text TEXT NOT NULL,
    threshold DECIMAL(20, 6) DEFAULT 0,
    currency VARCHAR(3),
    countries JSONB,
    severity VARCHAR(20) DEFAULT 'medium',
    effective_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Transaction Compliance Logs
CREATE TABLE IF NOT EXISTS transaction_compliance_logs (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER REFERENCES transactions(id),
    user_id INTEGER REFERENCES users(id),
    compliance_score INTEGER NOT NULL,
    risk_level VARCHAR(20) NOT NULL,
    violations JSONB,
    warnings JSONB,
    requires_manual_review BOOLEAN DEFAULT FALSE,
    screening_result JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Liquidity Pools
CREATE TABLE IF NOT EXISTS liquidity_pools (
    id SERIAL PRIMARY KEY,
    currency VARCHAR(3) UNIQUE NOT NULL,
    total_balance DECIMAL(20, 6) DEFAULT 0,
    available_balance DECIMAL(20, 6) DEFAULT 0,
    reserved_balance DECIMAL(20, 6) DEFAULT 0,
    target_ratio DECIMAL(5, 4) DEFAULT 0.2,
    current_ratio DECIMAL(5, 4) DEFAULT 0,
    last_rebalance TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- DAO Proposals
CREATE TABLE IF NOT EXISTS dao_proposals (
    id VARCHAR(100) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    proposer VARCHAR(100) NOT NULL,
    voting_start TIMESTAMP NOT NULL,
    voting_end TIMESTAMP NOT NULL,
    votes_for BIGINT DEFAULT 0,
    votes_against BIGINT DEFAULT 0,
    total_votes BIGINT DEFAULT 0,
    quorum_required BIGINT NOT NULL,
    parameters JSONB,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- DAO Votes
CREATE TABLE IF NOT EXISTS dao_votes (
    id SERIAL PRIMARY KEY,
    proposal_id VARCHAR(100) REFERENCES dao_proposals(id),
    voter VARCHAR(100) NOT NULL,
    vote VARCHAR(10) NOT NULL CHECK (vote IN ('for', 'against')),
    voting_power BIGINT NOT NULL,
    reason TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(proposal_id, voter)
);

-- User Governance Stakes
CREATE TABLE IF NOT EXISTS user_governance_stakes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    balance DECIMAL(20, 6) NOT NULL,
    stake_duration BIGINT NOT NULL, -- in milliseconds
    governance_multiplier DECIMAL(3, 2) DEFAULT 1.0,
    staked_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Fraud Analysis Logs
CREATE TABLE IF NOT EXISTS fraud_analysis_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    transaction_data JSONB NOT NULL,
    risk_score INTEGER NOT NULL,
    risk_level VARCHAR(20) NOT NULL,
    risk_factors JSONB,
    action VARCHAR(50) NOT NULL,
    is_confirmed_fraud BOOLEAN,
    created_at TIMESTAMP DEFAULT NOW()
);

-- User Devices (for fraud detection)
CREATE TABLE IF NOT EXISTS user_devices (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    device_fingerprint VARCHAR(255) NOT NULL,
    device_type VARCHAR(50),
    user_agent TEXT,
    first_seen TIMESTAMP DEFAULT NOW(),
    last_seen TIMESTAMP DEFAULT NOW(),
    is_trusted BOOLEAN DEFAULT FALSE
);

-- User Locations (for fraud detection)
CREATE TABLE IF NOT EXISTS user_locations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    country VARCHAR(2) NOT NULL,
    region VARCHAR(100),
    city VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    ip_address INET,
    first_seen TIMESTAMP DEFAULT NOW(),
    last_seen TIMESTAMP DEFAULT NOW()
);

-- Recipient Watchlist
CREATE TABLE IF NOT EXISTS recipient_watchlist (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255),
    phone VARCHAR(20),
    name VARCHAR(255),
    reason VARCHAR(255) NOT NULL,
    risk_level VARCHAR(20) DEFAULT 'medium',
    added_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- User Fraud Flags
CREATE TABLE IF NOT EXISTS user_fraud_flags (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    flag_type VARCHAR(50) NOT NULL,
    description TEXT,
    severity VARCHAR(20) DEFAULT 'medium',
    is_active BOOLEAN DEFAULT TRUE,
    flagged_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Conversation Logs
CREATE TABLE IF NOT EXISTS conversation_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    message TEXT NOT NULL,
    response TEXT NOT NULL,
    intent VARCHAR(100),
    language VARCHAR(5) DEFAULT 'en',
    confidence DECIMAL(5, 4),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Disputes
CREATE TABLE IF NOT EXISTS disputes (
    id VARCHAR(100) PRIMARY KEY,
    transaction_id INTEGER REFERENCES transactions(id),
    complainant VARCHAR(100) NOT NULL,
    respondent VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(20, 6) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    status VARCHAR(20) DEFAULT 'open',
    priority VARCHAR(20) DEFAULT 'medium',
    arbitrator_id VARCHAR(100),
    evidence JSONB DEFAULT '[]',
    resolution JSONB,
    deadline TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    resolved_at TIMESTAMP
);

-- Dispute Evidence
CREATE TABLE IF NOT EXISTS dispute_evidence (
    id VARCHAR(100) PRIMARY KEY,
    dispute_id VARCHAR(100) REFERENCES disputes(id),
    submitted_by VARCHAR(100) NOT NULL,
    evidence_type VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    attachments JSONB DEFAULT '[]',
    metadata JSONB DEFAULT '{}',
    verified BOOLEAN DEFAULT FALSE,
    submitted_at TIMESTAMP DEFAULT NOW()
);

-- Arbitrators
CREATE TABLE IF NOT EXISTS arbitrators (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    specializations JSONB DEFAULT '[]',
    rating DECIMAL(3, 2) DEFAULT 0,
    cases_handled INTEGER DEFAULT 0,
    current_caseload INTEGER DEFAULT 0,
    max_caseload INTEGER DEFAULT 10,
    languages JSONB DEFAULT '["en"]',
    hourly_rate DECIMAL(10, 2) DEFAULT 0,
    available BOOLEAN DEFAULT TRUE,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Escrow Contracts
CREATE TABLE IF NOT EXISTS escrow_contracts (
    id VARCHAR(100) PRIMARY KEY,
    transaction_id INTEGER REFERENCES transactions(id),
    dispute_id VARCHAR(100) REFERENCES disputes(id),
    algorand_contract_id VARCHAR(255),
    amount DECIMAL(20, 6) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    buyer VARCHAR(100),
    seller VARCHAR(100),
    terms JSONB DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'active',
    release_conditions JSONB DEFAULT '[]',
    resolution_tx VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP,
    resolved_at TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_compliance_rules_source ON compliance_rules(source);
CREATE INDEX IF NOT EXISTS idx_compliance_rules_type ON compliance_rules(type);
CREATE INDEX IF NOT EXISTS idx_compliance_logs_user_id ON transaction_compliance_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_compliance_logs_score ON transaction_compliance_logs(compliance_score);

CREATE INDEX IF NOT EXISTS idx_liquidity_pools_currency ON liquidity_pools(currency);
CREATE INDEX IF NOT EXISTS idx_dao_proposals_status ON dao_proposals(status);
CREATE INDEX IF NOT EXISTS idx_dao_proposals_voting_end ON dao_proposals(voting_end);
CREATE INDEX IF NOT EXISTS idx_dao_votes_proposal_id ON dao_votes(proposal_id);

CREATE INDEX IF NOT EXISTS idx_fraud_logs_user_id ON fraud_analysis_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_fraud_logs_risk_level ON fraud_analysis_logs(risk_level);
CREATE INDEX IF NOT EXISTS idx_user_devices_user_id ON user_devices(user_id);
CREATE INDEX IF NOT EXISTS idx_user_devices_fingerprint ON user_devices(device_fingerprint);
CREATE INDEX IF NOT EXISTS idx_user_locations_user_id ON user_locations(user_id);

CREATE INDEX IF NOT EXISTS idx_conversation_logs_user_id ON conversation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_intent ON conversation_logs(intent);

CREATE INDEX IF NOT EXISTS idx_disputes_status ON disputes(status);
CREATE INDEX IF NOT EXISTS idx_disputes_type ON disputes(type);
CREATE INDEX IF NOT EXISTS idx_disputes_complainant ON disputes(complainant);
CREATE INDEX IF NOT EXISTS idx_dispute_evidence_dispute_id ON dispute_evidence(dispute_id);

CREATE INDEX IF NOT EXISTS idx_arbitrators_available ON arbitrators(available);
CREATE INDEX IF NOT EXISTS idx_arbitrators_specializations ON arbitrators USING GIN(specializations);
CREATE INDEX IF NOT EXISTS idx_escrow_contracts_status ON escrow_contracts(status);

-- Create updated_at triggers for AI tables
CREATE TRIGGER update_compliance_rules_updated_at BEFORE UPDATE ON compliance_rules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_liquidity_pools_updated_at BEFORE UPDATE ON liquidity_pools FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_dao_proposals_updated_at BEFORE UPDATE ON dao_proposals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_governance_stakes_updated_at BEFORE UPDATE ON user_governance_stakes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_disputes_updated_at BEFORE UPDATE ON disputes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_arbitrators_updated_at BEFORE UPDATE ON arbitrators FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing

-- Sample arbitrators
INSERT INTO arbitrators (id, name, specializations, rating, languages, hourly_rate) VALUES
('arb_001', 'Alice Johnson', '["payment_disputes", "service_disputes"]', 4.8, '["en", "es"]', 150.00),
('arb_002', 'Bob Chen', '["fraud_cases", "high_value"]', 4.9, '["en", "zh"]', 200.00),
('arb_003', 'Carol Smith', '["refund_disputes", "quality_issues"]', 4.7, '["en", "fr"]', 125.00)
ON CONFLICT (id) DO NOTHING;

-- Sample liquidity pools
INSERT INTO liquidity_pools (currency, total_balance, available_balance, target_ratio) VALUES
('USD', 1000000.00, 800000.00, 0.4),
('EUR', 500000.00, 400000.00, 0.2),
('GBP', 300000.00, 250000.00, 0.15),
('NGN', 200000000.00, 150000000.00, 0.25)
ON CONFLICT (currency) DO NOTHING;

-- Sample compliance rules
INSERT INTO compliance_rules (rule_id, source, type, rule_text, threshold, severity) VALUES
('fatf_001', 'FATF', 'transaction_monitoring', 'Monitor transactions above $10,000', 10000, 'high'),
('aml_001', 'EU_AML', 'customer_screening', 'Enhanced due diligence for PEPs', 0, 'critical'),
('kyc_001', 'INTERNAL', 'identity_verification', 'Verify identity for transactions above $1,000', 1000, 'medium')
ON CONFLICT (rule_id) DO NOTHING;