-- Safe additive migration for Invoice lifecycle, Field Operations lifecycle, and i18n language preference.
-- Never drops or alters existing records.

ALTER TABLE "user"
  ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'hi'));

ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS invoice_state TEXT NOT NULL DEFAULT 'finalized'
    CHECK (invoice_state IN ('draft', 'finalized')),
  ADD COLUMN IF NOT EXISTS tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 28),
  ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  ADD COLUMN IF NOT EXISTS due_date DATE,
  ADD COLUMN IF NOT EXISTS invoice_language TEXT NOT NULL DEFAULT 'en'
    CHECK (invoice_language IN ('en', 'hi')),
  ADD COLUMN IF NOT EXISTS finalized_at TIMESTAMPTZ;

ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completion_remarks TEXT,
  ADD COLUMN IF NOT EXISTS eligible_for_invoice BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_jobs_booking_id ON jobs (booking_id);
CREATE INDEX IF NOT EXISTS idx_invoices_state ON invoices (invoice_state);
