-- KrishiFleet OS — Migration 006: Complete ERP + CRM Transformation
-- 100% additive & idempotent. Never drops or alters existing production data.

-- 1. Equipment serial number & engine-hour meter columns (additive)
ALTER TABLE equipment
  ADD COLUMN IF NOT EXISTS serial_number TEXT,
  ADD COLUMN IF NOT EXISTS current_engine_hours NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (current_engine_hours >= 0),
  ADD COLUMN IF NOT EXISTS service_interval_hours NUMERIC(10,2) NOT NULL DEFAULT 250 CHECK (service_interval_hours > 0),
  ADD COLUMN IF NOT EXISTS last_service_hours NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (last_service_hours >= 0),
  ADD COLUMN IF NOT EXISTS next_service_hours NUMERIC(10,2) NOT NULL DEFAULT 250 CHECK (next_service_hours >= 0),
  ADD COLUMN IF NOT EXISTS ownership_type TEXT NOT NULL DEFAULT 'owned'
    CHECK (ownership_type IN ('owned', 'leased', 'partner'));

-- 2. CRM Pipeline: Leads & Activity Timeline
CREATE TABLE IF NOT EXISTS crm_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_code TEXT UNIQUE NOT NULL,
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  farmer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  village TEXT,
  crop TEXT,
  land_area_acres NUMERIC(10,2),
  equipment_needed TEXT,
  expected_date DATE,
  source TEXT NOT NULL DEFAULT 'manual'
    CHECK (source IN ('manual', 'website', 'phone', 'missed_call', 'whatsapp', 'referral')),
  stage TEXT NOT NULL DEFAULT 'new'
    CHECK (stage IN ('new', 'inquiry', 'qualified', 'opportunity', 'quotation', 'approved', 'contracted', 'won', 'lost')),
  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  estimated_value NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (estimated_value >= 0),
  assigned_to TEXT,
  lost_reason TEXT,
  next_follow_up_at TIMESTAMPTZ,
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_leads_stage ON crm_leads (stage);
CREATE INDEX IF NOT EXISTS idx_crm_leads_phone ON crm_leads (phone);

CREATE TABLE IF NOT EXISTS crm_lead_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL DEFAULT 'note'
    CHECK (activity_type IN ('note', 'call', 'whatsapp', 'stage_change', 'quotation', 'follow_up', 'system')),
  from_stage TEXT,
  to_stage TEXT,
  summary TEXT NOT NULL,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_lead_activities_lead ON crm_lead_activities (lead_id);

-- 3. Rental Contract Lifecycle & Audit Events
CREATE TABLE IF NOT EXISTS rental_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_code TEXT UNIQUE NOT NULL,
  revision_no INT NOT NULL DEFAULT 1 CHECK (revision_no >= 1),
  lead_id UUID REFERENCES crm_leads(id) ON DELETE SET NULL,
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  equipment_id UUID REFERENCES equipment(id) ON DELETE SET NULL,
  operator_id UUID REFERENCES operators(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'quotation'
    CHECK (status IN ('draft', 'quotation', 'approved', 'active', 'extended', 'overdue', 'return_pending', 'closed', 'cancelled')),
  pricing_model TEXT NOT NULL DEFAULT 'hourly'
    CHECK (pricing_model IN ('hourly', 'per_acre', 'daily', 'weekly', 'monthly', 'custom')),
  unit_rate NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_rate >= 0),
  duration_units NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (duration_units > 0),
  security_deposit NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (security_deposit >= 0),
  deposit_refunded NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (deposit_refunded >= 0),
  damage_charges NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (damage_charges >= 0),
  late_return_charges NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (late_return_charges >= 0),
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  start_date DATE,
  expected_return_date DATE,
  actual_return_date DATE,
  delivery_location TEXT,
  terms TEXT,
  notes TEXT,
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rental_contracts_status ON rental_contracts (status);
CREATE INDEX IF NOT EXISTS idx_rental_contracts_farmer ON rental_contracts (farmer_id);

CREATE TABLE IF NOT EXISTS contract_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES rental_contracts(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Machine Runtime Meter Logs
CREATE TABLE IF NOT EXISTS equipment_runtime_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  contract_id UUID REFERENCES rental_contracts(id) ON DELETE SET NULL,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  previous_hours NUMERIC(10,2) NOT NULL CHECK (previous_hours >= 0),
  reading_hours NUMERIC(10,2) NOT NULL CHECK (reading_hours >= 0),
  hours_delta NUMERIC(10,2) NOT NULL,
  is_admin_correction BOOLEAN NOT NULL DEFAULT FALSE,
  correction_reason TEXT,
  recorded_by TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_runtime_logs_equipment ON equipment_runtime_logs (equipment_id, recorded_at DESC);

-- 5. Return Quality Inspections
CREATE TABLE IF NOT EXISTS return_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_code TEXT UNIQUE NOT NULL,
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  contract_id UUID REFERENCES rental_contracts(id) ON DELETE SET NULL,
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  overall_result TEXT NOT NULL CHECK (overall_result IN ('PASS', 'FAIL', 'NEEDS_REPAIR')),
  checklist JSONB NOT NULL DEFAULT '{}'::jsonb,
  damage_description TEXT,
  damage_charge NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (damage_charge >= 0),
  fuel_level_pct INT CHECK (fuel_level_pct IS NULL OR (fuel_level_pct >= 0 AND fuel_level_pct <= 100)),
  inspector_name TEXT NOT NULL,
  farmer_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  dispute_notes TEXT,
  return_meter_hours NUMERIC(10,2),
  created_by TEXT,
  inspected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_return_inspections_equipment ON return_inspections (equipment_id);

-- 6. Automated Maintenance & Quality-Failure Tasks
CREATE TABLE IF NOT EXISTS maintenance_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_code TEXT UNIQUE NOT NULL,
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  inspection_id UUID REFERENCES return_inspections(id) ON DELETE SET NULL,
  contract_id UUID REFERENCES rental_contracts(id) ON DELETE SET NULL,
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  task_type TEXT NOT NULL DEFAULT 'preventive'
    CHECK (task_type IN ('preventive', 'repair', 'inspection_failure', 'emergency')),
  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  failure_category TEXT,
  title TEXT NOT NULL,
  description TEXT,
  assigned_mechanic TEXT,
  estimated_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (estimated_cost >= 0),
  actual_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (actual_cost >= 0),
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'assigned', 'in_progress', 'awaiting_reinspection', 'completed', 'cancelled')),
  resolution_notes TEXT,
  approved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_maintenance_tasks_status ON maintenance_tasks (status);
CREATE INDEX IF NOT EXISTS idx_maintenance_tasks_equipment ON maintenance_tasks (equipment_id);

-- 7. Spare Parts Inventory & Stock Movements
CREATE TABLE IF NOT EXISTS spare_parts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  part_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  compatible_equipment TEXT,
  quantity_on_hand INT NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  reorder_threshold INT NOT NULL DEFAULT 5 CHECK (reorder_threshold >= 0),
  unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  supplier_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS spare_part_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  part_id UUID NOT NULL REFERENCES spare_parts(id) ON DELETE CASCADE,
  maintenance_task_id UUID REFERENCES maintenance_tasks(id) ON DELETE SET NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('purchase', 'maintenance_use', 'adjustment', 'return')),
  quantity_delta INT NOT NULL,
  unit_cost NUMERIC(12,2),
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Straw Reaper Follow-up Tasks
CREATE TABLE IF NOT EXISTS straw_reaper_followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  harvester_job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  farmer_name TEXT NOT NULL,
  phone TEXT,
  village TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'contacted', 'converted', 'declined', 'completed')),
  scheduled_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
