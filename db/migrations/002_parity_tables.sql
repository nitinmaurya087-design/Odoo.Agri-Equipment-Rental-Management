-- KrishiFleet OS — Forward Migration 002: Schema Parity Tables
-- Adds the 3 tables from original Supabase 002 migration omitted in 001_neon_schema.sql.
-- Note: Better Auth's "user" table replaces Supabase's "profiles" table.

CREATE TABLE IF NOT EXISTS operator_payout_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id UUID NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  rate_type TEXT NOT NULL DEFAULT 'hourly' CHECK (rate_type IN ('hourly', 'per_job')),
  rate_amount NUMERIC(10, 2) NOT NULL CHECK (rate_amount >= 0),
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subsidy_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES subsidy_applications(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS straw_reaper_followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  last_booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  last_booking_date DATE,
  follow_up_status TEXT NOT NULL DEFAULT 'pending' CHECK (follow_up_status IN ('pending', 'contacted', 'booked', 'declined')),
  next_follow_up_date DATE,
  outcome_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(farmer_id, last_booking_id)
);

CREATE INDEX IF NOT EXISTS idx_payout_rules_operator ON operator_payout_rules(operator_id);
CREATE INDEX IF NOT EXISTS idx_subsidy_docs_app ON subsidy_documents(application_id);
CREATE INDEX IF NOT EXISTS idx_sr_followups_farmer ON straw_reaper_followups(farmer_id);
