-- Blank apparel sold unprinted, plus pickup vs ship on orders.
-- Brand is not named yet. Colors are stand-ins. Prices are integer cents from the print price list.
-- Tee $5, sweater $10, hoodie $12, plus $2 for 3XL and larger.

ALTER TABLE orders ADD COLUMN fulfillment TEXT NOT NULL DEFAULT 'ship';

INSERT INTO vendors (id, slug, name, email, notes, active) VALUES (
  'vnd_lialvaro_blanks',
  'lialvaro-blanks',
  'LiAlvaro Blanks',
  NULL,
  'House blanks. Brand not named yet. Colors are stand-ins.',
  1
);

INSERT INTO products (
  id, slug, name, description, category, vendor_id, vendor_cut_bps, blank_cost_cents, image_url, active
) VALUES (
  'prd_blank_tee',
  'blank-tee',
  'Blank Tee',
  'Blank classic tee, sold unprinted. Brand to be confirmed. Colors shown are stand-ins until the blank supplier is named.',
  'blanks',
  'vnd_lialvaro_blanks',
  0,
  500,
  '/studio/tee-front.jpg',
  1
);

INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_s_black',
  'prd_blank_tee',
  'BLK-TEE-S-BLK',
  'Blank Tee / S / Black',
  'S',
  'Black',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_s_white',
  'prd_blank_tee',
  'BLK-TEE-S-WHT',
  'Blank Tee / S / White',
  'S',
  'White',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_s_navy',
  'prd_blank_tee',
  'BLK-TEE-S-NVY',
  'Blank Tee / S / Navy',
  'S',
  'Navy',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_s_grey',
  'prd_blank_tee',
  'BLK-TEE-S-GRY',
  'Blank Tee / S / Grey',
  'S',
  'Grey',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_m_black',
  'prd_blank_tee',
  'BLK-TEE-M-BLK',
  'Blank Tee / M / Black',
  'M',
  'Black',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_m_white',
  'prd_blank_tee',
  'BLK-TEE-M-WHT',
  'Blank Tee / M / White',
  'M',
  'White',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_m_navy',
  'prd_blank_tee',
  'BLK-TEE-M-NVY',
  'Blank Tee / M / Navy',
  'M',
  'Navy',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_m_grey',
  'prd_blank_tee',
  'BLK-TEE-M-GRY',
  'Blank Tee / M / Grey',
  'M',
  'Grey',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_l_black',
  'prd_blank_tee',
  'BLK-TEE-L-BLK',
  'Blank Tee / L / Black',
  'L',
  'Black',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_l_white',
  'prd_blank_tee',
  'BLK-TEE-L-WHT',
  'Blank Tee / L / White',
  'L',
  'White',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_l_navy',
  'prd_blank_tee',
  'BLK-TEE-L-NVY',
  'Blank Tee / L / Navy',
  'L',
  'Navy',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_l_grey',
  'prd_blank_tee',
  'BLK-TEE-L-GRY',
  'Blank Tee / L / Grey',
  'L',
  'Grey',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_xl_black',
  'prd_blank_tee',
  'BLK-TEE-XL-BLK',
  'Blank Tee / XL / Black',
  'XL',
  'Black',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_xl_white',
  'prd_blank_tee',
  'BLK-TEE-XL-WHT',
  'Blank Tee / XL / White',
  'XL',
  'White',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_xl_navy',
  'prd_blank_tee',
  'BLK-TEE-XL-NVY',
  'Blank Tee / XL / Navy',
  'XL',
  'Navy',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_xl_grey',
  'prd_blank_tee',
  'BLK-TEE-XL-GRY',
  'Blank Tee / XL / Grey',
  'XL',
  'Grey',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_2xl_black',
  'prd_blank_tee',
  'BLK-TEE-2XL-BLK',
  'Blank Tee / 2XL / Black',
  '2XL',
  'Black',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_2xl_white',
  'prd_blank_tee',
  'BLK-TEE-2XL-WHT',
  'Blank Tee / 2XL / White',
  '2XL',
  'White',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_2xl_navy',
  'prd_blank_tee',
  'BLK-TEE-2XL-NVY',
  'Blank Tee / 2XL / Navy',
  '2XL',
  'Navy',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_2xl_grey',
  'prd_blank_tee',
  'BLK-TEE-2XL-GRY',
  'Blank Tee / 2XL / Grey',
  '2XL',
  'Grey',
  'local',
  500,
  500,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_3xl_black',
  'prd_blank_tee',
  'BLK-TEE-3XL-BLK',
  'Blank Tee / 3XL / Black',
  '3XL',
  'Black',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_3xl_white',
  'prd_blank_tee',
  'BLK-TEE-3XL-WHT',
  'Blank Tee / 3XL / White',
  '3XL',
  'White',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_3xl_navy',
  'prd_blank_tee',
  'BLK-TEE-3XL-NVY',
  'Blank Tee / 3XL / Navy',
  '3XL',
  'Navy',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_3xl_grey',
  'prd_blank_tee',
  'BLK-TEE-3XL-GRY',
  'Blank Tee / 3XL / Grey',
  '3XL',
  'Grey',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_4xl_black',
  'prd_blank_tee',
  'BLK-TEE-4XL-BLK',
  'Blank Tee / 4XL / Black',
  '4XL',
  'Black',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_4xl_white',
  'prd_blank_tee',
  'BLK-TEE-4XL-WHT',
  'Blank Tee / 4XL / White',
  '4XL',
  'White',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_4xl_navy',
  'prd_blank_tee',
  'BLK-TEE-4XL-NVY',
  'Blank Tee / 4XL / Navy',
  '4XL',
  'Navy',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_4xl_grey',
  'prd_blank_tee',
  'BLK-TEE-4XL-GRY',
  'Blank Tee / 4XL / Grey',
  '4XL',
  'Grey',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_5xl_black',
  'prd_blank_tee',
  'BLK-TEE-5XL-BLK',
  'Blank Tee / 5XL / Black',
  '5XL',
  'Black',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_5xl_white',
  'prd_blank_tee',
  'BLK-TEE-5XL-WHT',
  'Blank Tee / 5XL / White',
  '5XL',
  'White',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_5xl_navy',
  'prd_blank_tee',
  'BLK-TEE-5XL-NVY',
  'Blank Tee / 5XL / Navy',
  '5XL',
  'Navy',
  'local',
  700,
  700,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_tee_5xl_grey',
  'prd_blank_tee',
  'BLK-TEE-5XL-GRY',
  'Blank Tee / 5XL / Grey',
  '5XL',
  'Grey',
  'local',
  700,
  700,
  'usd',
  1
);

INSERT INTO products (
  id, slug, name, description, category, vendor_id, vendor_cut_bps, blank_cost_cents, image_url, active
) VALUES (
  'prd_blank_sweater',
  'blank-sweater',
  'Blank Sweater',
  'Blank crewneck sweatshirt, sold unprinted. Brand to be confirmed. Colors shown are stand-ins until the blank supplier is named.',
  'blanks',
  'vnd_lialvaro_blanks',
  0,
  1000,
  '/images/products/blank-sweater.svg',
  1
);

INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_s_black',
  'prd_blank_sweater',
  'BLK-SWT-S-BLK',
  'Blank Sweater / S / Black',
  'S',
  'Black',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_s_white',
  'prd_blank_sweater',
  'BLK-SWT-S-WHT',
  'Blank Sweater / S / White',
  'S',
  'White',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_s_navy',
  'prd_blank_sweater',
  'BLK-SWT-S-NVY',
  'Blank Sweater / S / Navy',
  'S',
  'Navy',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_s_grey',
  'prd_blank_sweater',
  'BLK-SWT-S-GRY',
  'Blank Sweater / S / Grey',
  'S',
  'Grey',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_m_black',
  'prd_blank_sweater',
  'BLK-SWT-M-BLK',
  'Blank Sweater / M / Black',
  'M',
  'Black',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_m_white',
  'prd_blank_sweater',
  'BLK-SWT-M-WHT',
  'Blank Sweater / M / White',
  'M',
  'White',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_m_navy',
  'prd_blank_sweater',
  'BLK-SWT-M-NVY',
  'Blank Sweater / M / Navy',
  'M',
  'Navy',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_m_grey',
  'prd_blank_sweater',
  'BLK-SWT-M-GRY',
  'Blank Sweater / M / Grey',
  'M',
  'Grey',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_l_black',
  'prd_blank_sweater',
  'BLK-SWT-L-BLK',
  'Blank Sweater / L / Black',
  'L',
  'Black',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_l_white',
  'prd_blank_sweater',
  'BLK-SWT-L-WHT',
  'Blank Sweater / L / White',
  'L',
  'White',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_l_navy',
  'prd_blank_sweater',
  'BLK-SWT-L-NVY',
  'Blank Sweater / L / Navy',
  'L',
  'Navy',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_l_grey',
  'prd_blank_sweater',
  'BLK-SWT-L-GRY',
  'Blank Sweater / L / Grey',
  'L',
  'Grey',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_xl_black',
  'prd_blank_sweater',
  'BLK-SWT-XL-BLK',
  'Blank Sweater / XL / Black',
  'XL',
  'Black',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_xl_white',
  'prd_blank_sweater',
  'BLK-SWT-XL-WHT',
  'Blank Sweater / XL / White',
  'XL',
  'White',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_xl_navy',
  'prd_blank_sweater',
  'BLK-SWT-XL-NVY',
  'Blank Sweater / XL / Navy',
  'XL',
  'Navy',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_xl_grey',
  'prd_blank_sweater',
  'BLK-SWT-XL-GRY',
  'Blank Sweater / XL / Grey',
  'XL',
  'Grey',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_2xl_black',
  'prd_blank_sweater',
  'BLK-SWT-2XL-BLK',
  'Blank Sweater / 2XL / Black',
  '2XL',
  'Black',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_2xl_white',
  'prd_blank_sweater',
  'BLK-SWT-2XL-WHT',
  'Blank Sweater / 2XL / White',
  '2XL',
  'White',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_2xl_navy',
  'prd_blank_sweater',
  'BLK-SWT-2XL-NVY',
  'Blank Sweater / 2XL / Navy',
  '2XL',
  'Navy',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_2xl_grey',
  'prd_blank_sweater',
  'BLK-SWT-2XL-GRY',
  'Blank Sweater / 2XL / Grey',
  '2XL',
  'Grey',
  'local',
  1000,
  1000,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_3xl_black',
  'prd_blank_sweater',
  'BLK-SWT-3XL-BLK',
  'Blank Sweater / 3XL / Black',
  '3XL',
  'Black',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_3xl_white',
  'prd_blank_sweater',
  'BLK-SWT-3XL-WHT',
  'Blank Sweater / 3XL / White',
  '3XL',
  'White',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_3xl_navy',
  'prd_blank_sweater',
  'BLK-SWT-3XL-NVY',
  'Blank Sweater / 3XL / Navy',
  '3XL',
  'Navy',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_3xl_grey',
  'prd_blank_sweater',
  'BLK-SWT-3XL-GRY',
  'Blank Sweater / 3XL / Grey',
  '3XL',
  'Grey',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_4xl_black',
  'prd_blank_sweater',
  'BLK-SWT-4XL-BLK',
  'Blank Sweater / 4XL / Black',
  '4XL',
  'Black',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_4xl_white',
  'prd_blank_sweater',
  'BLK-SWT-4XL-WHT',
  'Blank Sweater / 4XL / White',
  '4XL',
  'White',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_4xl_navy',
  'prd_blank_sweater',
  'BLK-SWT-4XL-NVY',
  'Blank Sweater / 4XL / Navy',
  '4XL',
  'Navy',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_4xl_grey',
  'prd_blank_sweater',
  'BLK-SWT-4XL-GRY',
  'Blank Sweater / 4XL / Grey',
  '4XL',
  'Grey',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_5xl_black',
  'prd_blank_sweater',
  'BLK-SWT-5XL-BLK',
  'Blank Sweater / 5XL / Black',
  '5XL',
  'Black',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_5xl_white',
  'prd_blank_sweater',
  'BLK-SWT-5XL-WHT',
  'Blank Sweater / 5XL / White',
  '5XL',
  'White',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_5xl_navy',
  'prd_blank_sweater',
  'BLK-SWT-5XL-NVY',
  'Blank Sweater / 5XL / Navy',
  '5XL',
  'Navy',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_sweater_5xl_grey',
  'prd_blank_sweater',
  'BLK-SWT-5XL-GRY',
  'Blank Sweater / 5XL / Grey',
  '5XL',
  'Grey',
  'local',
  1200,
  1200,
  'usd',
  1
);

INSERT INTO products (
  id, slug, name, description, category, vendor_id, vendor_cut_bps, blank_cost_cents, image_url, active
) VALUES (
  'prd_blank_hoodie',
  'blank-hoodie',
  'Blank Hoodie',
  'Blank pullover hoodie, sold unprinted. Brand to be confirmed. Colors shown are stand-ins until the blank supplier is named.',
  'blanks',
  'vnd_lialvaro_blanks',
  0,
  1200,
  '/studio/hoodie-front.jpg',
  1
);

INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_s_black',
  'prd_blank_hoodie',
  'BLK-HOD-S-BLK',
  'Blank Hoodie / S / Black',
  'S',
  'Black',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_s_white',
  'prd_blank_hoodie',
  'BLK-HOD-S-WHT',
  'Blank Hoodie / S / White',
  'S',
  'White',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_s_navy',
  'prd_blank_hoodie',
  'BLK-HOD-S-NVY',
  'Blank Hoodie / S / Navy',
  'S',
  'Navy',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_s_grey',
  'prd_blank_hoodie',
  'BLK-HOD-S-GRY',
  'Blank Hoodie / S / Grey',
  'S',
  'Grey',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_m_black',
  'prd_blank_hoodie',
  'BLK-HOD-M-BLK',
  'Blank Hoodie / M / Black',
  'M',
  'Black',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_m_white',
  'prd_blank_hoodie',
  'BLK-HOD-M-WHT',
  'Blank Hoodie / M / White',
  'M',
  'White',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_m_navy',
  'prd_blank_hoodie',
  'BLK-HOD-M-NVY',
  'Blank Hoodie / M / Navy',
  'M',
  'Navy',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_m_grey',
  'prd_blank_hoodie',
  'BLK-HOD-M-GRY',
  'Blank Hoodie / M / Grey',
  'M',
  'Grey',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_l_black',
  'prd_blank_hoodie',
  'BLK-HOD-L-BLK',
  'Blank Hoodie / L / Black',
  'L',
  'Black',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_l_white',
  'prd_blank_hoodie',
  'BLK-HOD-L-WHT',
  'Blank Hoodie / L / White',
  'L',
  'White',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_l_navy',
  'prd_blank_hoodie',
  'BLK-HOD-L-NVY',
  'Blank Hoodie / L / Navy',
  'L',
  'Navy',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_l_grey',
  'prd_blank_hoodie',
  'BLK-HOD-L-GRY',
  'Blank Hoodie / L / Grey',
  'L',
  'Grey',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_xl_black',
  'prd_blank_hoodie',
  'BLK-HOD-XL-BLK',
  'Blank Hoodie / XL / Black',
  'XL',
  'Black',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_xl_white',
  'prd_blank_hoodie',
  'BLK-HOD-XL-WHT',
  'Blank Hoodie / XL / White',
  'XL',
  'White',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_xl_navy',
  'prd_blank_hoodie',
  'BLK-HOD-XL-NVY',
  'Blank Hoodie / XL / Navy',
  'XL',
  'Navy',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_xl_grey',
  'prd_blank_hoodie',
  'BLK-HOD-XL-GRY',
  'Blank Hoodie / XL / Grey',
  'XL',
  'Grey',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_2xl_black',
  'prd_blank_hoodie',
  'BLK-HOD-2XL-BLK',
  'Blank Hoodie / 2XL / Black',
  '2XL',
  'Black',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_2xl_white',
  'prd_blank_hoodie',
  'BLK-HOD-2XL-WHT',
  'Blank Hoodie / 2XL / White',
  '2XL',
  'White',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_2xl_navy',
  'prd_blank_hoodie',
  'BLK-HOD-2XL-NVY',
  'Blank Hoodie / 2XL / Navy',
  '2XL',
  'Navy',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_2xl_grey',
  'prd_blank_hoodie',
  'BLK-HOD-2XL-GRY',
  'Blank Hoodie / 2XL / Grey',
  '2XL',
  'Grey',
  'local',
  1200,
  1200,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_3xl_black',
  'prd_blank_hoodie',
  'BLK-HOD-3XL-BLK',
  'Blank Hoodie / 3XL / Black',
  '3XL',
  'Black',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_3xl_white',
  'prd_blank_hoodie',
  'BLK-HOD-3XL-WHT',
  'Blank Hoodie / 3XL / White',
  '3XL',
  'White',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_3xl_navy',
  'prd_blank_hoodie',
  'BLK-HOD-3XL-NVY',
  'Blank Hoodie / 3XL / Navy',
  '3XL',
  'Navy',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_3xl_grey',
  'prd_blank_hoodie',
  'BLK-HOD-3XL-GRY',
  'Blank Hoodie / 3XL / Grey',
  '3XL',
  'Grey',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_4xl_black',
  'prd_blank_hoodie',
  'BLK-HOD-4XL-BLK',
  'Blank Hoodie / 4XL / Black',
  '4XL',
  'Black',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_4xl_white',
  'prd_blank_hoodie',
  'BLK-HOD-4XL-WHT',
  'Blank Hoodie / 4XL / White',
  '4XL',
  'White',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_4xl_navy',
  'prd_blank_hoodie',
  'BLK-HOD-4XL-NVY',
  'Blank Hoodie / 4XL / Navy',
  '4XL',
  'Navy',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_4xl_grey',
  'prd_blank_hoodie',
  'BLK-HOD-4XL-GRY',
  'Blank Hoodie / 4XL / Grey',
  '4XL',
  'Grey',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_5xl_black',
  'prd_blank_hoodie',
  'BLK-HOD-5XL-BLK',
  'Blank Hoodie / 5XL / Black',
  '5XL',
  'Black',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_5xl_white',
  'prd_blank_hoodie',
  'BLK-HOD-5XL-WHT',
  'Blank Hoodie / 5XL / White',
  '5XL',
  'White',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_5xl_navy',
  'prd_blank_hoodie',
  'BLK-HOD-5XL-NVY',
  'Blank Hoodie / 5XL / Navy',
  '5XL',
  'Navy',
  'local',
  1400,
  1400,
  'usd',
  1
);
INSERT INTO variants (
  id, product_id, sku, name, size, color, lane, blank_cost_cents, retail_price_cents, currency, active
) VALUES (
  'var_blank_hoodie_5xl_grey',
  'prd_blank_hoodie',
  'BLK-HOD-5XL-GRY',
  'Blank Hoodie / 5XL / Grey',
  '5XL',
  'Grey',
  'local',
  1400,
  1400,
  'usd',
  1
);
