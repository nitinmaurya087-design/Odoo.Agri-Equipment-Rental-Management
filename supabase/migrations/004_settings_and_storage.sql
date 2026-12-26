-- Extension Migration 004: Business Settings & Additional Private Storage Buckets
-- Run after 001, 002, and 003 migrations

-- 1. Business Settings (Module 17 - Settings & System Management)
CREATE TABLE IF NOT EXISTS public.business_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_name TEXT NOT NULL DEFAULT 'KrishiFleet OS',
  contact_phone TEXT,
  contact_email TEXT,
  address TEXT,
  currency_code TEXT NOT NULL DEFAULT 'INR',
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  tax_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  tax_label TEXT NOT NULL DEFAULT 'GST',
  tax_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (tax_rate >= 0 AND tax_rate <= 100),
  default_hourly_rate NUMERIC(10, 2) NOT NULL DEFAULT 650.00 CHECK (default_hourly_rate >= 0),
  default_daily_rate NUMERIC(10, 2) NOT NULL DEFAULT 3500.00 CHECK (default_daily_rate >= 0),
  notify_booking_events BOOLEAN NOT NULL DEFAULT TRUE,
  notify_payment_events BOOLEAN NOT NULL DEFAULT TRUE,
  notify_maintenance_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed a single default settings row if none exists
INSERT INTO public.business_settings (business_name, tax_enabled, tax_rate)
SELECT 'KrishiFleet OS', FALSE, 0.00
WHERE NOT EXISTS (SELECT 1 FROM public.business_settings);

ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read business_settings"
  ON public.business_settings FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Authenticated update business_settings"
  ON public.business_settings FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

-- 2. Additional Private Storage Buckets requested for Enterprise Compliance
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('farmer-documents', 'farmer-documents', false),
  ('operator-documents', 'operator-documents', false),
  ('invoice-files', 'invoice-files', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated access farmer documents"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'farmer-documents')
  WITH CHECK (bucket_id = 'farmer-documents');

CREATE POLICY "Authenticated access operator documents"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'operator-documents')
  WITH CHECK (bucket_id = 'operator-documents');

CREATE POLICY "Authenticated access invoice files"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'invoice-files')
  WITH CHECK (bucket_id = 'invoice-files');
