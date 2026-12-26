-- Extension Migration 003: Audit Logs & Supabase Storage Buckets
-- Run after 001_initial_schema.sql and 002_extended_modules.sql

-- 1. Audit Logs for financial and operational traceability
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  action TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs(created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read audit_logs" ON public.audit_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated insert audit_logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (true);

-- 2. Storage Buckets (Equipment images, Job before/after photos, Private Subsidy & Maintenance docs)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('equipment-images', 'equipment-images', true),
  ('job-photos', 'job-photos', false),
  ('subsidy-documents', 'subsidy-documents', false),
  ('maintenance-docs', 'maintenance-docs', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
CREATE POLICY "Public read equipment images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'equipment-images');

CREATE POLICY "Authenticated upload equipment images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'equipment-images');

CREATE POLICY "Authenticated access private job photos"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'job-photos')
  WITH CHECK (bucket_id = 'job-photos');

CREATE POLICY "Authenticated access private subsidy documents"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'subsidy-documents')
  WITH CHECK (bucket_id = 'subsidy-documents');

CREATE POLICY "Authenticated access private maintenance docs"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'maintenance-docs')
  WITH CHECK (bucket_id = 'maintenance-docs');
