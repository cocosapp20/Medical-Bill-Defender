-- Initialize Medical Bill Defender Database
-- This script runs on first database creation

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pg_trgm for fuzzy text search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- =============================================================================
-- CORE ENTITIES
-- =============================================================================

CREATE TABLE IF NOT EXISTS hospital_systems (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    cms_ccn VARCHAR(10),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hospitals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    system_id UUID REFERENCES hospital_systems(id),
    name VARCHAR(255) NOT NULL,
    cms_ccn VARCHAR(10),
    npi VARCHAR(10),
    facility_type VARCHAR(50),
    website_url TEXT,
    mrf_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hospital_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hospital_id UUID NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    state CHAR(2) NOT NULL,
    zip_code VARCHAR(10) NOT NULL,
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hospital_locations_geo ON hospital_locations(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_hospital_locations_zip ON hospital_locations(zip_code);

-- =============================================================================
-- PROCEDURE & CODE MAPPINGS
-- =============================================================================

CREATE TABLE IF NOT EXISTS procedure_families (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    body_system VARCHAR(100),
    common_search_terms TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_procedure_families_search
    ON procedure_families USING GIN(common_search_terms);

CREATE TABLE IF NOT EXISTS procedure_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(20) NOT NULL,
    code_type VARCHAR(10) NOT NULL,
    description TEXT,
    short_description VARCHAR(255),
    family_id UUID REFERENCES procedure_families(id),
    is_primary_for_family BOOLEAN DEFAULT false,
    effective_date DATE,
    termination_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(code, code_type)
);

CREATE INDEX IF NOT EXISTS idx_procedure_codes_code ON procedure_codes(code);
CREATE INDEX IF NOT EXISTS idx_procedure_codes_family ON procedure_codes(family_id);

-- =============================================================================
-- PAYER INFORMATION
-- =============================================================================

CREATE TABLE IF NOT EXISTS payers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    canonical_name VARCHAR(255) NOT NULL UNIQUE,
    display_name VARCHAR(255),
    payer_type VARCHAR(50),
    parent_payer_id UUID REFERENCES payers(id),
    logo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payer_aliases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payer_id UUID NOT NULL REFERENCES payers(id) ON DELETE CASCADE,
    alias VARCHAR(255) NOT NULL,
    source VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payer_aliases_alias ON payer_aliases(LOWER(alias));

-- =============================================================================
-- PRICING DATA
-- =============================================================================

CREATE TABLE IF NOT EXISTS ingestion_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hospital_id UUID NOT NULL REFERENCES hospitals(id),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    status VARCHAR(20) DEFAULT 'running',
    source_url TEXT,
    source_file_name VARCHAR(255),
    source_file_hash VARCHAR(64),
    source_file_size_bytes BIGINT,
    source_file_date DATE,
    records_processed INT DEFAULT 0,
    records_inserted INT DEFAULT 0,
    records_updated INT DEFAULT 0,
    records_failed INT DEFAULT 0,
    error_log JSONB,
    adapter_used VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ingestion_runs_hospital ON ingestion_runs(hospital_id);
CREATE INDEX IF NOT EXISTS idx_ingestion_runs_status ON ingestion_runs(status);

CREATE TABLE IF NOT EXISTS cash_prices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hospital_id UUID NOT NULL REFERENCES hospitals(id),
    procedure_code_id UUID NOT NULL REFERENCES procedure_codes(id),
    ingestion_run_id UUID NOT NULL REFERENCES ingestion_runs(id),
    gross_charge DECIMAL(12,2),
    discounted_cash_price DECIMAL(12,2),
    minimum_price DECIMAL(12,2),
    maximum_price DECIMAL(12,2),
    billing_class VARCHAR(20),
    setting VARCHAR(20),
    raw_description TEXT,
    raw_code VARCHAR(50),
    quality_score DECIMAL(5,2),
    quality_flags JSONB,
    effective_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cash_prices_hospital ON cash_prices(hospital_id);
CREATE INDEX IF NOT EXISTS idx_cash_prices_procedure ON cash_prices(procedure_code_id);

CREATE TABLE IF NOT EXISTS negotiated_rates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hospital_id UUID NOT NULL REFERENCES hospitals(id),
    procedure_code_id UUID NOT NULL REFERENCES procedure_codes(id),
    payer_id UUID NOT NULL REFERENCES payers(id),
    ingestion_run_id UUID NOT NULL REFERENCES ingestion_runs(id),
    negotiated_rate DECIMAL(12,2),
    rate_type VARCHAR(30),
    rate_percent DECIMAL(5,2),
    billing_class VARCHAR(20),
    setting VARCHAR(20),
    plan_name VARCHAR(255),
    raw_payer_name VARCHAR(255),
    raw_description TEXT,
    raw_code VARCHAR(50),
    quality_score DECIMAL(5,2),
    quality_flags JSONB,
    effective_date DATE,
    expiration_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_negotiated_rates_hospital ON negotiated_rates(hospital_id);
CREATE INDEX IF NOT EXISTS idx_negotiated_rates_procedure ON negotiated_rates(procedure_code_id);
CREATE INDEX IF NOT EXISTS idx_negotiated_rates_payer ON negotiated_rates(payer_id);
CREATE INDEX IF NOT EXISTS idx_negotiated_rates_composite ON negotiated_rates(hospital_id, procedure_code_id, payer_id);

-- =============================================================================
-- DATA QUALITY
-- =============================================================================

CREATE TABLE IF NOT EXISTS hospital_data_quality (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hospital_id UUID NOT NULL REFERENCES hospitals(id) UNIQUE,
    last_ingestion_run_id UUID REFERENCES ingestion_runs(id),
    last_successful_ingestion TIMESTAMPTZ,
    total_procedures INT DEFAULT 0,
    total_payers INT DEFAULT 0,
    avg_quality_score DECIMAL(5,2),
    recency_score DECIMAL(5,2),
    completeness_score DECIMAL(5,2),
    validity_score DECIMAL(5,2),
    has_cash_prices BOOLEAN DEFAULT false,
    has_negotiated_rates BOOLEAN DEFAULT false,
    confidence_tier VARCHAR(10),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS procedure_baselines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    procedure_code_id UUID NOT NULL REFERENCES procedure_codes(id),
    cash_median DECIMAL(12,2),
    cash_mean DECIMAL(12,2),
    cash_stddev DECIMAL(12,2),
    cash_p25 DECIMAL(12,2),
    cash_p75 DECIMAL(12,2),
    cash_sample_size INT,
    negotiated_median DECIMAL(12,2),
    negotiated_mean DECIMAL(12,2),
    negotiated_stddev DECIMAL(12,2),
    negotiated_sample_size INT,
    region VARCHAR(50),
    calculation_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(procedure_code_id, region)
);

CREATE INDEX IF NOT EXISTS idx_procedure_baselines_procedure ON procedure_baselines(procedure_code_id);

-- =============================================================================
-- HELPER FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION calculate_distance_miles(
    lat1 DECIMAL, lon1 DECIMAL,
    lat2 DECIMAL, lon2 DECIMAL
) RETURNS DECIMAL AS $$
DECLARE
    R CONSTANT DECIMAL := 3959;
    dlat DECIMAL;
    dlon DECIMAL;
    a DECIMAL;
    c DECIMAL;
BEGIN
    dlat := RADIANS(lat2 - lat1);
    dlon := RADIANS(lon2 - lon1);
    a := SIN(dlat/2)^2 + COS(RADIANS(lat1)) * COS(RADIANS(lat2)) * SIN(dlon/2)^2;
    c := 2 * ASIN(SQRT(a));
    RETURN R * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- =============================================================================
-- SEED DATA
-- =============================================================================

-- Insert some common payers
INSERT INTO payers (canonical_name, display_name, payer_type) VALUES
    ('Blue Cross Blue Shield', 'Blue Cross Blue Shield', 'commercial'),
    ('Aetna', 'Aetna', 'commercial'),
    ('United Healthcare', 'United Healthcare', 'commercial'),
    ('Cigna', 'Cigna', 'commercial'),
    ('Kaiser Permanente', 'Kaiser Permanente', 'commercial'),
    ('Humana', 'Humana', 'commercial'),
    ('Medicare', 'Medicare', 'medicare'),
    ('Medicaid', 'Medicaid', 'medicaid')
ON CONFLICT (canonical_name) DO NOTHING;

-- Insert payer aliases
INSERT INTO payer_aliases (payer_id, alias, source)
SELECT id, 'BCBS', 'manual' FROM payers WHERE canonical_name = 'Blue Cross Blue Shield'
ON CONFLICT DO NOTHING;

INSERT INTO payer_aliases (payer_id, alias, source)
SELECT id, 'Blue Cross', 'manual' FROM payers WHERE canonical_name = 'Blue Cross Blue Shield'
ON CONFLICT DO NOTHING;

INSERT INTO payer_aliases (payer_id, alias, source)
SELECT id, 'UHC', 'manual' FROM payers WHERE canonical_name = 'United Healthcare'
ON CONFLICT DO NOTHING;

INSERT INTO payer_aliases (payer_id, alias, source)
SELECT id, 'United', 'manual' FROM payers WHERE canonical_name = 'United Healthcare'
ON CONFLICT DO NOTHING;

-- Insert some common procedure families
INSERT INTO procedure_families (name, description, body_system, common_search_terms) VALUES
    ('Knee Replacement', 'Total or partial replacement of the knee joint', 'Musculoskeletal', ARRAY['knee replacement', 'knee surgery', 'TKR', 'arthroplasty']),
    ('Knee Arthroscopy', 'Minimally invasive knee surgery', 'Musculoskeletal', ARRAY['knee scope', 'arthroscopy', 'meniscus']),
    ('Hip Replacement', 'Total or partial replacement of the hip joint', 'Musculoskeletal', ARRAY['hip replacement', 'hip surgery', 'THR']),
    ('Colonoscopy', 'Examination of the large intestine', 'Digestive', ARRAY['colonoscopy', 'colon screening', 'bowel exam']),
    ('CT Scan', 'Computed tomography imaging', 'Diagnostic', ARRAY['CT', 'CAT scan', 'computed tomography']),
    ('MRI', 'Magnetic resonance imaging', 'Diagnostic', ARRAY['MRI', 'magnetic resonance']),
    ('Cesarean Section', 'Surgical delivery', 'Obstetrics', ARRAY['c-section', 'cesarean', 'csection'])
ON CONFLICT DO NOTHING;

-- Database initialization complete
