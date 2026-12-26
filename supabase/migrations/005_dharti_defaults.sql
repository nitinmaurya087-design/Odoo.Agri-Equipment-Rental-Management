-- Extension Migration 005: Dharti Agri Rentals Configurable Service Rates & Canonical Acres
-- Run after 001, 002, 003, and 004 migrations

ALTER TABLE public.fields
  ADD COLUMN IF NOT EXISTS area_acres NUMERIC(10, 4);

ALTER TABLE public.fields
  ADD COLUMN IF NOT EXISTS local_bigha_factor NUMERIC(10, 4);

CREATE TABLE IF NOT EXISTS public.service_rates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_key TEXT UNIQUE NOT NULL,
  service_name TEXT NOT NULL,
  billing_unit TEXT NOT NULL CHECK (billing_unit IN ('hour', 'acre', 'day')),
  rate_amount NUMERIC(10, 2) NOT NULL CHECK (rate_amount >= 0),
  deposit_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  gst_applicable BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.service_rates (service_key, service_name, billing_unit, rate_amount, deposit_amount, gst_applicable)
VALUES
  ('tractor_rotavator', 'Tractor + Rotavator', 'hour', 1000.00, 0.00, FALSE),
  ('seed_drill', 'Seed Drill', 'acre', 900.00, 0.00, FALSE),
  ('combine_harvester', 'Combine Harvester', 'acre', 2000.00, 0.00, FALSE),
  ('small_tools', 'Small Tools', 'day', 300.00, 1000.00, FALSE)
ON CONFLICT (service_key) DO NOTHING;

ALTER TABLE public.service_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read service_rates"
  ON public.service_rates FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated update service_rates"
  ON public.service_rates FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
