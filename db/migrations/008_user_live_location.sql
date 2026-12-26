-- KrishiFleet OS — Migration 008: Authenticated User Latest Live Location
-- Strictly 1 row per user (UPSERT only — avoids unlimited location history rows).
-- 100% additive & idempotent. Never touches existing tables or data.

CREATE TABLE IF NOT EXISTS user_live_locations (
  user_id TEXT PRIMARY KEY,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  accuracy_m DOUBLE PRECISION CHECK (accuracy_m >= 0),
  tracking_status TEXT NOT NULL DEFAULT 'live'
    CHECK (tracking_status IN ('live', 'stale', 'offline')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
