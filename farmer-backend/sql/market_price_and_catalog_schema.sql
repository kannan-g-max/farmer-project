-- Product categories (manageable from Admin Dashboard)
CREATE TABLE IF NOT EXISTS product_categories (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL,
    tamil_name VARCHAR(120) NULL,
    description VARCHAR(255) NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_product_categories_name (name)
);

-- Expand crop_catalog for Tamil names, category mapping, and Agmarknet aliases.
-- MySQL does not support ADD COLUMN IF NOT EXISTS, so guard each column with metadata checks.
SET @crop_tamil_name_exists := (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'crop_catalog' AND column_name = 'tamil_name'
);
SET @add_crop_tamil_name := IF(@crop_tamil_name_exists > 0,
    'SELECT 1', 'ALTER TABLE crop_catalog ADD COLUMN tamil_name VARCHAR(120) NULL');
PREPARE add_crop_tamil_name_stmt FROM @add_crop_tamil_name;
EXECUTE add_crop_tamil_name_stmt;
DEALLOCATE PREPARE add_crop_tamil_name_stmt;

SET @crop_category_id_exists := (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'crop_catalog' AND column_name = 'category_id'
);
SET @add_crop_category_id := IF(@crop_category_id_exists > 0,
    'SELECT 1', 'ALTER TABLE crop_catalog ADD COLUMN category_id BIGINT NULL');
PREPARE add_crop_category_id_stmt FROM @add_crop_category_id;
EXECUTE add_crop_category_id_stmt;
DEALLOCATE PREPARE add_crop_category_id_stmt;

SET @crop_category_name_exists := (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'crop_catalog' AND column_name = 'category_name'
);
SET @add_crop_category_name := IF(@crop_category_name_exists > 0,
    'SELECT 1', 'ALTER TABLE crop_catalog ADD COLUMN category_name VARCHAR(80) NULL');
PREPARE add_crop_category_name_stmt FROM @add_crop_category_name;
EXECUTE add_crop_category_name_stmt;
DEALLOCATE PREPARE add_crop_category_name_stmt;

SET @crop_aliases_exists := (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'crop_catalog' AND column_name = 'commodity_aliases'
);
SET @add_crop_aliases := IF(@crop_aliases_exists > 0,
    'SELECT 1', 'ALTER TABLE crop_catalog ADD COLUMN commodity_aliases VARCHAR(500) NULL');
PREPARE add_crop_aliases_stmt FROM @add_crop_aliases;
EXECUTE add_crop_aliases_stmt;
DEALLOCATE PREPARE add_crop_aliases_stmt;

SET @crop_default_unit_exists := (
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'crop_catalog' AND column_name = 'default_unit'
);
SET @add_crop_default_unit := IF(@crop_default_unit_exists > 0,
    'SELECT 1', 'ALTER TABLE crop_catalog ADD COLUMN default_unit VARCHAR(20) NOT NULL DEFAULT ''kg''');
PREPARE add_crop_default_unit_stmt FROM @add_crop_default_unit;
EXECUTE add_crop_default_unit_stmt;
DEALLOCATE PREPARE add_crop_default_unit_stmt;

-- Market price synchronization schedule configuration (singleton id = 1)
CREATE TABLE IF NOT EXISTS market_price_sync_config (
    id BIGINT NOT NULL,
    refresh_mode VARCHAR(20) NOT NULL DEFAULT 'DAILY',
    daily_time VARCHAR(5) NOT NULL DEFAULT '06:00',
    last_success_at DATETIME NULL,
    next_scheduled_at DATETIME NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(120) NULL,
    PRIMARY KEY (id)
);

INSERT IGNORE INTO market_price_sync_config (id, refresh_mode, daily_time)
VALUES (1, 'DAILY', '06:00');

-- Market price synchronization audit logs
CREATE TABLE IF NOT EXISTS market_price_sync_log (
    id BIGINT NOT NULL AUTO_INCREMENT,
    trigger_type VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    records_fetched INT NOT NULL DEFAULT 0,
    records_inserted INT NOT NULL DEFAULT 0,
    records_updated INT NOT NULL DEFAULT 0,
    records_deleted INT NOT NULL DEFAULT 0,
    records_skipped INT NOT NULL DEFAULT 0,
    error_message TEXT NULL,
    triggered_by VARCHAR(120) NULL,
    started_at DATETIME NOT NULL,
    completed_at DATETIME NULL,
    PRIMARY KEY (id),
    KEY idx_market_price_sync_log_started (started_at)
);

-- Seed initial agricultural categories
INSERT IGNORE INTO product_categories (name, tamil_name, description, active)
VALUES
    ('Cereals', 'தானியங்கள்', 'Staple grain crops such as rice, wheat, maize, millets, and barley', TRUE),
    ('Pulses', 'பருப்பு வகைகள்', 'Protein-rich legumes and lentils', TRUE),
    ('Oilseeds', 'எண்ணெய் வித்துக்கள்', 'Edible and industrial oilseed crops', TRUE),
    ('Vegetables', 'காய்கறிகள்', 'Fresh farm vegetables', TRUE),
    ('Fruits', 'பழங்கள்', 'Fresh orchard and tropical fruits', TRUE),
    ('Spices', 'மசாலாப் பொருட்கள்', 'Aromatic spices and condiments', TRUE),
    ('Commercial Crops', 'வணிகப் பயிர்கள்', 'Fibre and cash crops', TRUE),
    ('Plantation Crops', 'தோட்டப் பயிர்கள்', 'Estate and plantation produce', TRUE);

-- Seed & map initial crop catalog (updates legacy UNMAPPED entries without duplicating)
INSERT INTO crop_catalog (name, tamil_name, category_id, category_name, agmarknet_commodity, commodity_aliases, default_unit, shelf_life_hours, min_price_per_kg, active)
SELECT v.name, v.tamil_name, c.id, c.name, v.agmarknet_commodity, v.commodity_aliases, 'kg', v.shelf_life_hours, v.min_price_per_kg, TRUE
FROM (
    SELECT 'Rice' AS name, 'அரிசி' AS tamil_name, 'Cereals' AS cat_name, 'Rice' AS agmarknet_commodity, 'Paddy(Dhan)(Common),Paddy(Dhan)(Basmati),Rice' AS commodity_aliases, 4320 AS shelf_life_hours, 32.00 AS min_price_per_kg
    UNION ALL SELECT 'Wheat', 'கோதுமை', 'Cereals', 'Wheat', 'Wheat,Lokwan', 4320, 24.00
    UNION ALL SELECT 'Maize', 'மக்காச்சோளம்', 'Cereals', 'Maize', 'Maize', 2160, 18.00
    UNION ALL SELECT 'Millets', 'சிறுதானியங்கள்', 'Cereals', 'Bajra(Pearl Millet/Cumbu)', 'Bajra(Pearl Millet/Cumbu),Ragi (Finger Millet),Jowar(Sorghum),Foxtail Millet', 4320, 26.00
    UNION ALL SELECT 'Barley', 'பார்லி', 'Cereals', 'Barley (Jau)', 'Barley (Jau),Barley', 4320, 22.00
    UNION ALL SELECT 'Black Gram', 'உளுந்து', 'Pulses', 'Black Gram (Urd Beans)(Whole)', 'Black Gram (Urd Beans)(Whole),Black Gram Dal (Urd Dal)', 4320, 65.00
    UNION ALL SELECT 'Green Gram', 'பாசிப்பயறு', 'Pulses', 'Green Gram (Moong)(Whole)', 'Green Gram (Moong)(Whole),Green Gram Dal (Moong Dal)', 4320, 68.00
    UNION ALL SELECT 'Red Gram', 'துவரம் பருப்பு', 'Pulses', 'Arhar (Tur/Red Gram)(Whole)', 'Arhar (Tur/Red Gram)(Whole),Arhar Dal(Tur Dal),Red Gram', 4320, 70.00
    UNION ALL SELECT 'Chickpeas', 'கொண்டைக்கடலை', 'Pulses', 'Bengal Gram(Gram)(Whole)', 'Bengal Gram(Gram)(Whole),Kabuli Chana(Chickpeas-White),Bengal Gram Dal (Chana Dal)', 4320, 55.00
    UNION ALL SELECT 'Lentils', 'மசூர் பருப்பு', 'Pulses', 'Lentil (Masur)(Whole)', 'Lentil (Masur)(Whole),Masur Dal', 4320, 60.00
    UNION ALL SELECT 'Groundnut', 'நிலக்கடலை', 'Oilseeds', 'Groundnut', 'Groundnut,Groundnut (Split),Ground Nut Seed', 2160, 55.00
    UNION ALL SELECT 'Sesame', 'எள்', 'Oilseeds', 'Sesamum(Sesame,Gingelly,Til)', 'Sesamum(Sesame,Gingelly,Til),Sesame', 4320, 90.00
    UNION ALL SELECT 'Sunflower', 'சூரியகாந்தி', 'Oilseeds', 'Sunflower', 'Sunflower,Sunflower Seed', 2160, 45.00
    UNION ALL SELECT 'Mustard', 'கடுகு', 'Oilseeds', 'Mustard', 'Mustard,Mustard Oil', 4320, 50.00
    UNION ALL SELECT 'Soybean', 'சோயாபீன்', 'Oilseeds', 'Soyabean', 'Soyabean,Soybean', 4320, 40.00
    UNION ALL SELECT 'Tomato', 'தக்காளி', 'Vegetables', 'Tomato', 'Tomato', 72, 10.00
    UNION ALL SELECT 'Onion', 'வெங்காயம்', 'Vegetables', 'Onion', 'Onion,Onion Green', 720, 15.00
    UNION ALL SELECT 'Potato', 'உருளைக்கிழங்கு', 'Vegetables', 'Potato', 'Potato', 720, 12.00
    UNION ALL SELECT 'Brinjal', 'கத்திரிக்காய்', 'Vegetables', 'Brinjal', 'Brinjal', 72, 12.00
    UNION ALL SELECT 'Bhindi', 'வெண்டைக்காய்', 'Vegetables', 'Bhindi(Ladies Finger)', 'Bhindi(Ladies Finger),Bhindi', 48, 15.00
    UNION ALL SELECT 'Drumstick', 'முருங்கைக்காய்', 'Vegetables', 'Drumstick', 'Drumstick', 96, 20.00
    UNION ALL SELECT 'Carrot', 'கேரட்', 'Vegetables', 'Carrot', 'Carrot', 240, 18.00
    UNION ALL SELECT 'Cabbage', 'முட்டைக்கோஸ்', 'Vegetables', 'Cabbage', 'Cabbage', 168, 12.00
    UNION ALL SELECT 'Cauliflower', 'காலிஃபிளவர்', 'Vegetables', 'Cauliflower', 'Cauliflower', 120, 15.00
    UNION ALL SELECT 'Beans', 'பீன்ஸ்', 'Vegetables', 'French Beans (Frasbean)', 'French Beans (Frasbean),Beans,Cluster beans,Cowpea(Veg)', 96, 25.00
    UNION ALL SELECT 'Green Chilli', 'பச்சை மிளகாய்', 'Vegetables', 'Green Chilli', 'Green Chilli,Chilli Red', 120, 25.00
    UNION ALL SELECT 'Banana', 'வாழைப்பழம்', 'Fruits', 'Banana', 'Banana,Banana - Green', 120, 20.00
    UNION ALL SELECT 'Mango', 'மாம்பழம்', 'Fruits', 'Mango', 'Mango,Mango (Raw-Ripe)', 120, 30.00
    UNION ALL SELECT 'Coconut', 'தேங்காய்', 'Fruits', 'Coconut', 'Coconut,Tender Coconut', 720, 25.00
    UNION ALL SELECT 'Papaya', 'பப்பாளி', 'Fruits', 'Papaya', 'Papaya,Papaya (Raw)', 96, 15.00
    UNION ALL SELECT 'Guava', 'கொய்யா', 'Fruits', 'Guava', 'Guava', 96, 22.00
    UNION ALL SELECT 'Grapes', 'திராட்சை', 'Fruits', 'Grapes', 'Grapes', 96, 40.00
    UNION ALL SELECT 'Watermelon', 'தர்பூசணி', 'Fruits', 'Water Melon', 'Water Melon,Watermelon', 168, 10.00
    UNION ALL SELECT 'Pomegranate', 'மாதுளை', 'Fruits', 'Pomegranate', 'Pomegranate', 240, 60.00
    UNION ALL SELECT 'Turmeric', 'மஞ்சள்', 'Spices', 'Turmeric', 'Turmeric,Turmeric (raw)', 4320, 75.00
    UNION ALL SELECT 'Pepper', 'மிளகு', 'Spices', 'Black Pepper', 'Black Pepper,Pepper garbled,Pepper ungarbled', 8760, 350.00
    UNION ALL SELECT 'Ginger', 'இஞ்சி', 'Spices', 'Ginger(Green)', 'Ginger(Green),Ginger(Dry)', 720, 45.00
    UNION ALL SELECT 'Garlic', 'பூண்டு', 'Spices', 'Garlic', 'Garlic', 2160, 60.00
    UNION ALL SELECT 'Cardamom', 'ஏலக்காய்', 'Spices', 'Cardamoms', 'Cardamoms,Cardamom', 4320, 750.00
    UNION ALL SELECT 'Coriander', 'கொத்தமல்லி', 'Spices', 'Coriander(Leaves)', 'Coriander(Leaves),Corriander seed', 48, 20.00
    UNION ALL SELECT 'Cotton', 'பருத்தி', 'Commercial Crops', 'Cotton', 'Cotton,Cotton Seed', 4320, 55.00
    UNION ALL SELECT 'Sugarcane', 'கரும்பு', 'Commercial Crops', 'Sugarcane', 'Sugarcane', 120, 3.00
    UNION ALL SELECT 'Jute', 'சணல்', 'Commercial Crops', 'Jute', 'Jute', 4320, 40.00
    UNION ALL SELECT 'Tobacco', 'புகையிலை', 'Commercial Crops', 'Tobacco', 'Tobacco', 4320, 90.00
    UNION ALL SELECT 'Tea', 'தேயிலை', 'Plantation Crops', 'Tea', 'Tea', 8760, 120.00
    UNION ALL SELECT 'Coffee', 'காபி', 'Plantation Crops', 'Coffee', 'Coffee', 8760, 180.00
    UNION ALL SELECT 'Rubber', 'ரப்பர்', 'Plantation Crops', 'Rubber', 'Rubber', 8760, 140.00
) v
JOIN product_categories c ON c.name = v.cat_name
ON DUPLICATE KEY UPDATE
    tamil_name = COALESCE(NULLIF(crop_catalog.tamil_name, ''), VALUES(tamil_name)),
    category_id = COALESCE(crop_catalog.category_id, VALUES(category_id)),
    category_name = COALESCE(NULLIF(crop_catalog.category_name, ''), VALUES(category_name)),
    agmarknet_commodity = CASE
        WHEN crop_catalog.agmarknet_commodity IS NULL OR crop_catalog.agmarknet_commodity = '' OR UPPER(crop_catalog.agmarknet_commodity) = 'UNMAPPED'
            THEN VALUES(agmarknet_commodity)
        ELSE crop_catalog.agmarknet_commodity
    END,
    commodity_aliases = COALESCE(NULLIF(crop_catalog.commodity_aliases, ''), VALUES(commodity_aliases));

-- A market/APMC name is not globally unique: include state and district in the price key.
-- Safe to run on both existing databases (created by Hibernate ddl-auto=update) and fresh ones.
SET @old_price_key := (
    SELECT COUNT(*) FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'mandi_price_daily'
      AND index_name = 'uk_mandi_price_daily_market_crop_date'
);
SET @drop_old_key := IF(@old_price_key > 0,
    'ALTER TABLE mandi_price_daily DROP INDEX uk_mandi_price_daily_market_crop_date',
    'SELECT 1');
PREPARE drop_old_key_stmt FROM @drop_old_key;
EXECUTE drop_old_key_stmt;
DEALLOCATE PREPARE drop_old_key_stmt;

SET @new_price_key := (
    SELECT COUNT(*) FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'mandi_price_daily'
      AND index_name = 'uk_mandi_price_daily_location_crop_date'
);
SET @add_new_key := IF(@new_price_key = 0,
    'ALTER TABLE mandi_price_daily ADD UNIQUE KEY uk_mandi_price_daily_location_crop_date (state, district, market, commodity, variety, grade, arrival_date)',
    'SELECT 1');
PREPARE add_new_key_stmt FROM @add_new_key;
EXECUTE add_new_key_stmt;
DEALLOCATE PREPARE add_new_key_stmt;
