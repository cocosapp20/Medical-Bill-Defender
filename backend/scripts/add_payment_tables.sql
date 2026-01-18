-- Migration: Add Payment Security System Tables
-- Date: 2026-01-17
-- Description: Adds tables for payment methods, transactions, POA documents, and case activations

-- 1. Payment Methods (stores Stripe payment method references)
CREATE TABLE IF NOT EXISTS payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Stripe references (never store raw card numbers)
    stripe_payment_method_id VARCHAR(255) NOT NULL,
    stripe_customer_id VARCHAR(255) NOT NULL,

    -- Card display info (safe to store)
    card_last_four VARCHAR(4),
    card_brand VARCHAR(20),
    card_exp_month INTEGER,
    card_exp_year INTEGER,

    -- Status
    is_default BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,

    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_methods_user ON payment_methods(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_methods_stripe ON payment_methods(stripe_payment_method_id);

-- 2. Payment Transactions (all payment records)
CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    payment_method_id UUID REFERENCES payment_methods(id),

    -- Transaction details
    transaction_type VARCHAR(30) NOT NULL, -- deposit, success_fee, refund, affirm_payout
    amount NUMERIC(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'usd',
    description TEXT,

    -- Stripe references
    stripe_payment_intent_id VARCHAR(255),
    stripe_charge_id VARCHAR(255),

    -- Affirm references (if BNPL payment)
    affirm_checkout_id VARCHAR(255),
    affirm_charge_id VARCHAR(255),
    is_affirm_payment BOOLEAN DEFAULT FALSE,

    -- Status
    status VARCHAR(20) DEFAULT 'pending', -- pending, succeeded, failed, refunded
    failure_reason TEXT,

    -- Metadata
    metadata JSONB,

    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_user ON payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_type ON payment_transactions(transaction_type);

-- 3. POA Documents (Limited Power of Attorney)
CREATE TABLE IF NOT EXISTS poa_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bill_id UUID NOT NULL REFERENCES uploaded_bills(id) ON DELETE CASCADE,

    -- Document content
    document_version VARCHAR(10) DEFAULT '1.0',
    document_text TEXT NOT NULL,

    -- Signature capture (for legal validity)
    signature_data TEXT, -- Base64 encoded PNG
    signature_ip_address VARCHAR(45),
    signature_user_agent TEXT,
    signed_at TIMESTAMP,

    -- Provider information
    provider_name VARCHAR(255),
    provider_address TEXT,
    account_number VARCHAR(100),

    -- Patient information
    patient_name VARCHAR(255),
    patient_address TEXT,

    -- Validity period
    effective_date DATE,
    expiration_date DATE,

    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_poa_documents_user ON poa_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_poa_documents_bill ON poa_documents(bill_id);

-- 4. Case Activations (activated dispute cases)
CREATE TABLE IF NOT EXISTS case_activations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_id UUID NOT NULL UNIQUE REFERENCES uploaded_bills(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    payment_method_id UUID REFERENCES payment_methods(id),
    poa_document_id UUID REFERENCES poa_documents(id),

    -- Deposit tracking
    deposit_amount NUMERIC(10, 2) DEFAULT 49.00,
    deposit_transaction_id UUID REFERENCES payment_transactions(id),
    deposit_status VARCHAR(20) DEFAULT 'pending', -- pending, paid, refunded, credited

    -- Fee authorization
    authorized_fee_percent NUMERIC(5, 2) DEFAULT 25.00,
    max_fee_amount NUMERIC(10, 2) DEFAULT 2000.00,
    fee_authorization_text TEXT,

    -- Case status
    status VARCHAR(20) DEFAULT 'active', -- active, won, lost, cancelled
    activated_at TIMESTAMP DEFAULT NOW(),
    resolved_at TIMESTAMP,

    -- Outcome tracking
    original_bill_amount NUMERIC(12, 2),
    final_bill_amount NUMERIC(12, 2),
    savings_amount NUMERIC(12, 2),
    savings_proof_path TEXT,

    -- Success fee
    success_fee_amount NUMERIC(10, 2),
    success_fee_transaction_id UUID REFERENCES payment_transactions(id),
    success_fee_status VARCHAR(20), -- pending, paid, affirm_pending, affirm_paid

    -- Affirm payment plan
    used_affirm BOOLEAN DEFAULT FALSE,
    affirm_loan_id VARCHAR(255),

    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_case_activations_user ON case_activations(user_id);
CREATE INDEX IF NOT EXISTS idx_case_activations_bill ON case_activations(bill_id);
CREATE INDEX IF NOT EXISTS idx_case_activations_status ON case_activations(status);

-- Add stripe_customer_id to users table for Stripe customer tracking
ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_customer_id VARCHAR(255);
CREATE INDEX IF NOT EXISTS idx_users_stripe_customer ON users(stripe_customer_id);

-- Success message
SELECT 'Payment tables created successfully!' AS result;
