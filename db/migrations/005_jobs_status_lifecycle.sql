-- Safe additive migration: expand jobs_status_check to match the Field Operations
-- lifecycle states used by src/app/api/jobs/route.ts (draft, assigned, paused).
-- Never drops or modifies existing rows.

ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_status_check;

ALTER TABLE jobs
  ADD CONSTRAINT jobs_status_check
  CHECK (
    status IN (
      'draft',
      'scheduled',
      'assigned',
      'in_progress',
      'paused',
      'completed',
      'delayed',
      'cancelled'
    )
  );
