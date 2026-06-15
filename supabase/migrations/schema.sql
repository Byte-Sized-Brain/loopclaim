-- TerraRun Database Schema
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    total_distance NUMERIC DEFAULT 0,
    total_territory NUMERIC DEFAULT 0,
    runs_count INT DEFAULT 0,
    current_streak INT DEFAULT 0,
    longest_streak INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TERRITORIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS territories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name TEXT,
    geojson JSONB NOT NULL,
    area NUMERIC NOT NULL,
    center_lat NUMERIC,
    center_lng NUMERIC,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- RUNS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    territory_id UUID REFERENCES territories(id) ON DELETE SET NULL,
    route_geojson JSONB,
    distance NUMERIC,
    duration INT,
    pace NUMERIC,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SPONSOR ZONES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS sponsor_zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_name TEXT NOT NULL,
    brand_logo_url TEXT,
    geojson JSONB NOT NULL,
    coupon_code TEXT NOT NULL,
    coupon_description TEXT,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- USER SPONSOR UNLOCKS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS user_sponsor_unlocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    zone_id UUID REFERENCES sponsor_zones(id) ON DELETE CASCADE,
    unlocked_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, zone_id)
);

-- ============================================
-- ACHIEVEMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    badge_key TEXT NOT NULL,
    badge_name TEXT NOT NULL,
    badge_icon TEXT,
    badge_color TEXT,
    earned_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE territories ENABLE ROW LEVEL SECURITY;
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sponsor_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sponsor_unlocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;

-- ============================================
-- USERS POLICIES
-- ============================================
CREATE POLICY "Users can view all profiles"
    ON users FOR SELECT
    USING (true);

CREATE POLICY "Users can insert their own profile"
    ON users FOR INSERT
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
    ON users FOR UPDATE
    USING (auth.uid() = id);

-- ============================================
-- TERRITORIES POLICIES
-- ============================================
CREATE POLICY "Anyone can view territories"
    ON territories FOR SELECT
    USING (true);

CREATE POLICY "Authenticated users can insert territories"
    ON territories FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own territories"
    ON territories FOR UPDATE
    USING (auth.uid() = user_id);

-- ============================================
-- RUNS POLICIES
-- ============================================
CREATE POLICY "Anyone can view runs"
    ON runs FOR SELECT
    USING (true);

CREATE POLICY "Users can insert their own runs"
    ON runs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ============================================
-- SPONSOR ZONES POLICIES
-- ============================================
CREATE POLICY "Anyone can view active sponsor zones"
    ON sponsor_zones FOR SELECT
    USING (active = true);

-- ============================================
-- USER SPONSOR UNLOCKS POLICIES
-- ============================================
CREATE POLICY "Users can view their own unlocks"
    ON user_sponsor_unlocks FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own unlocks"
    ON user_sponsor_unlocks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ============================================
-- ACHIEVEMENTS POLICIES
-- ============================================
CREATE POLICY "Users can view their own achievements"
    ON achievements FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own achievements"
    ON achievements FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_territories_user_id ON territories(user_id);
CREATE INDEX IF NOT EXISTS idx_runs_user_id ON runs(user_id);
CREATE INDEX IF NOT EXISTS idx_achievements_user_id ON achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sponsor_unlocks_user_id ON user_sponsor_unlocks(user_id);