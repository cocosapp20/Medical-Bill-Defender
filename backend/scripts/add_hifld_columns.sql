-- =============================================================================
-- Migration: Add HIFLD source columns to hospitals table
-- =============================================================================

-- Add new HIFLD-specific columns
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS hifld_id INTEGER;
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS beds INTEGER;
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS trauma_level VARCHAR(20);
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS has_helipad BOOLEAN;
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS owner_type VARCHAR(50);
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS telephone VARCHAR(20);

-- Add CCN matching metadata
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS ccn_match_score NUMERIC(5,2);
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS ccn_match_method VARCHAR(20);

-- Add indexes for lookups
CREATE INDEX IF NOT EXISTS idx_hospitals_ccn ON hospitals(cms_ccn);
CREATE INDEX IF NOT EXISTS idx_hospitals_hifld ON hospitals(hifld_id);

-- Add comment for documentation
COMMENT ON COLUMN hospitals.hifld_id IS 'HIFLD OBJECTID for tracking updates from source';
COMMENT ON COLUMN hospitals.cms_ccn IS 'CMS Certification Number matched from POS file';
COMMENT ON COLUMN hospitals.ccn_match_score IS 'Confidence score (0-100) for HIFLD to CCN matching';
COMMENT ON COLUMN hospitals.ccn_match_method IS 'How CCN was matched: exact, fuzzy, address, manual';
