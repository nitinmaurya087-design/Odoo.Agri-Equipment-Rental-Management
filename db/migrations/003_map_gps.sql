-- Additive GPS & Map Module Migration for KrishiFleet OS (Safe: IF NOT EXISTS)
-- Never drops or alters existing records.

ALTER TABLE equipment
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180),
  ADD COLUMN IF NOT EXISTS gps_accuracy_m DOUBLE PRECISION CHECK (gps_accuracy_m >= 0),
  ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMPTZ;

ALTER TABLE operators
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180),
  ADD COLUMN IF NOT EXISTS gps_accuracy_m DOUBLE PRECISION CHECK (gps_accuracy_m >= 0),
  ADD COLUMN IF NOT EXISTS tracking_consent BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS tracking_status TEXT NOT NULL DEFAULT 'offline'
    CHECK (tracking_status IN ('live', 'stale', 'offline')),
  ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMPTZ;

ALTER TABLE farmers
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180);

ALTER TABLE fields
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180);

ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180);

CREATE TABLE IF NOT EXISTS operator_location_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id UUID NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  equipment_id UUID REFERENCES equipment(id) ON DELETE SET NULL,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  accuracy_m DOUBLE PRECISION CHECK (accuracy_m >= 0),
  tracking_status TEXT NOT NULL DEFAULT 'live'
    CHECK (tracking_status IN ('live', 'stale', 'offline')),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_operator_loc_operator_time
  ON operator_location_updates (operator_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_equipment_coords
  ON equipment (latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_coords
  ON jobs (latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
