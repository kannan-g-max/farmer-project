-- Add crop reference to product listings if not already present.
-- MySQL does not support ADD COLUMN IF NOT EXISTS, so use metadata checks.
SET @crop_id_exists := (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'products' AND column_name = 'crop_id'
);
SET @add_crop_id := IF(@crop_id_exists > 0,
    'SELECT 1',
    'ALTER TABLE products ADD COLUMN crop_id BIGINT NULL');
PREPARE add_crop_id_stmt FROM @add_crop_id;
EXECUTE add_crop_id_stmt;
DEALLOCATE PREPARE add_crop_id_stmt;

-- Log rule-based price suggestions and the final per-kg price chosen by the farmer.
CREATE TABLE IF NOT EXISTS price_suggestion_log (
    id BIGINT NOT NULL AUTO_INCREMENT,
    farmer_id BIGINT NOT NULL,
    listing_id BIGINT NULL,
    crop_id BIGINT NOT NULL,
    district VARCHAR(120) NOT NULL,
    state VARCHAR(100) NULL,
    market VARCHAR(160) NULL,
    benchmark_per_kg DECIMAL(12, 4) NULL,
    suggested_per_kg DECIMAL(12, 4) NULL,
    farmer_price_per_kg DECIMAL(12, 4) NULL,
    as_of_date DATE NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_price_suggestion_farmer_listing (farmer_id, listing_id),
    KEY idx_price_suggestion_crop_district (crop_id, district)
);

-- Add the location context columns to databases created before this feature.
SET @state_exists := (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'price_suggestion_log' AND column_name = 'state'
);
SET @add_state := IF(@state_exists > 0,
    'SELECT 1',
    'ALTER TABLE price_suggestion_log ADD COLUMN state VARCHAR(100) NULL');
PREPARE add_state_stmt FROM @add_state;
EXECUTE add_state_stmt;
DEALLOCATE PREPARE add_state_stmt;

SET @market_exists := (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'price_suggestion_log' AND column_name = 'market'
);
SET @add_market := IF(@market_exists > 0,
    'SELECT 1',
    'ALTER TABLE price_suggestion_log ADD COLUMN market VARCHAR(160) NULL');
PREPARE add_market_stmt FROM @add_market;
EXECUTE add_market_stmt;
DEALLOCATE PREPARE add_market_stmt;
