CREATE TABLE IF NOT EXISTS crop_catalog (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL,
    agmarknet_commodity VARCHAR(160) NOT NULL DEFAULT 'UNMAPPED',
    shelf_life_hours INT NOT NULL,
    min_price_per_kg DECIMAL(12, 2) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    UNIQUE KEY uk_crop_catalog_name (name)
);

CREATE TABLE IF NOT EXISTS mandi_market (
    id BIGINT NOT NULL AUTO_INCREMENT,
    state VARCHAR(100) NOT NULL,
    district VARCHAR(120) NOT NULL,
    market_name VARCHAR(160) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_mandi_market_location (state, district, market_name)
);

CREATE TABLE IF NOT EXISTS mandi_price_daily (
    id BIGINT NOT NULL AUTO_INCREMENT,
    state VARCHAR(100) NOT NULL,
    district VARCHAR(120) NOT NULL,
    market VARCHAR(160) NOT NULL,
    commodity VARCHAR(160) NOT NULL,
    variety VARCHAR(120) NOT NULL DEFAULT '',
    grade VARCHAR(80) NOT NULL DEFAULT '',
    arrival_date DATE NOT NULL,
    min_price_quintal DECIMAL(14, 2) NOT NULL,
    max_price_quintal DECIMAL(14, 2) NOT NULL,
    modal_price_quintal DECIMAL(14, 2) NOT NULL,
    pulled_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_mandi_price_daily_market_crop_date
        (market, commodity, variety, grade, arrival_date),
    KEY idx_mandi_price_district_date (state, district, commodity, arrival_date),
    KEY idx_mandi_price_state_date (state, commodity, arrival_date)
);

INSERT IGNORE INTO crop_catalog (name, agmarknet_commodity, shelf_life_hours, min_price_per_kg, active)
VALUES
    ('Tomato', 'UNMAPPED', 72, 10.00, TRUE),
    ('Onion', 'UNMAPPED', 720, 15.00, TRUE),
    ('Potato', 'UNMAPPED', 720, 12.00, TRUE),
    ('Brinjal', 'UNMAPPED', 72, 12.00, TRUE),
    ('Bhindi', 'UNMAPPED', 48, 15.00, TRUE),
    ('Banana', 'UNMAPPED', 120, 20.00, TRUE),
    ('Coconut', 'UNMAPPED', 720, 25.00, TRUE),
    ('Mango', 'UNMAPPED', 120, 30.00, TRUE);