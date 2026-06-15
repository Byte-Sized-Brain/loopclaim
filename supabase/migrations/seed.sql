-- TerraRun Seed Data
-- Sponsor Zones for 4 major brands (around NYC area)

-- ============================================
-- SPONSOR ZONE: Nike - Midtown Manhattan
-- ============================================
INSERT INTO sponsor_zones (brand_name, brand_logo_url, geojson, coupon_code, coupon_description, active) VALUES (
    'Nike',
    'https://logo.clearbit.com/nike.com',
    '{
        "type": "Polygon",
        "coordinates": [[
            [-73.985, 40.755],
            [-73.975, 40.755],
            [-73.975, 40.765],
            [-73.985, 40.765],
            [-73.985, 40.755]
        ]]
    }'::jsonb,
    'NIKE-RUN-2024',
    '20% off all Nike running shoes and apparel',
    true
);

-- ============================================
-- SPONSOR ZONE: Adidas - Brooklyn
-- ============================================
INSERT INTO sponsor_zones (brand_name, brand_logo_url, geojson, coupon_code, coupon_description, active) VALUES (
    'Adidas',
    'https://logo.clearbit.com/adidas.com',
    '{
        "type": "Polygon",
        "coordinates": [[
            [-73.990, 40.700],
            [-73.978, 40.700],
            [-73.978, 40.710],
            [-73.990, 40.710],
            [-73.990, 40.700]
        ]]
    }'::jsonb,
    'ADIDAS-TERRA-24',
    '25% off Adidas Ultraboost with code',
    true
);

-- ============================================
-- SPONSOR ZONE: Gatorade - Central Park area
-- ============================================
INSERT INTO sponsor_zones (brand_name, brand_logo_url, geojson, coupon_code, coupon_description, active) VALUES (
    'Gatorade',
    'https://logo.clearbit.com/gatorade.com',
    '{
        "type": "Polygon",
        "coordinates": [[
            [-73.975, 40.768],
            [-73.965, 40.768],
            [-73.965, 40.778],
            [-73.975, 40.778],
            [-73.975, 40.768]
        ]]
    }'::jsonb,
    'GATORADE-RUN24',
    'Free Gatorade Energy+ with any purchase',
    true
);

-- ============================================
-- SPONSOR ZONE: Under Armour - Financial District
-- ============================================
INSERT INTO sponsor_zones (brand_name, brand_logo_url, geojson, coupon_code, coupon_description, active) VALUES (
    'Under Armour',
    'https://logo.clearbit.com/underarmour.com',
    '{
        "type": "Polygon",
        "coordinates": [[
            [-74.015, 40.705],
            [-74.005, 40.705],
            [-74.005, 40.715],
            [-74.015, 40.715],
            [-74.015, 40.705]
        ]]
    }'::jsonb,
    'UA-TURF-2024',
    '$15 off $75+ order at Under Armour',
    true
);