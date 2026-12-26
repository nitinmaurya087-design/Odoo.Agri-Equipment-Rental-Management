-- KrishiFleet OS — Consolidated Neon PostgreSQL Schema (Zero Supabase Dependencies)
-- Includes Better Auth tables + all 17 business modules + Settings + Audit + Dharti Defaults

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==========================================
-- 1. Better Auth Tables
-- ==========================================
CREATE TABLE IF NOT EXISTS "user" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  image TEXT,
  role TEXT NOT NULL DEFAULT 'staff',
  phone TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "session" (
  id TEXT PRIMARY KEY,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  token TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  id TEXT PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" TIMESTAMPTZ,
  "refreshTokenExpiresAt" TIMESTAMPTZ,
  scope TEXT,
  password TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "verification" (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "createdAt" TIMESTAMPTZ,
  "updatedAt" TIMESTAMPTZ
);

-- ==========================================
-- 2. Core Business Tables (Modules 1-17)
-- ==========================================
CREATE TABLE IF NOT EXISTS villages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  taluka TEXT,
  district TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Maharashtra',
  pincode TEXT,
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(name, district, state)
);

CREATE TABLE IF NOT EXISTS farmers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  mobile TEXT NOT NULL UNIQUE,
  alternate_mobile TEXT,
  address TEXT,
  village_id UUID REFERENCES villages(id) ON DELETE SET NULL,
  district TEXT,
  state TEXT DEFAULT 'Maharashtra',
  id_type TEXT,
  id_number TEXT,
  profile_photo_url TEXT,
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS farmer_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  village_id UUID REFERENCES villages(id) ON DELETE SET NULL,
  leader_farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (discount_percent >= 0 AND discount_percent <= 50),
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS farmer_group_members (
  group_id UUID NOT NULL REFERENCES farmer_groups(id) ON DELETE CASCADE,
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (group_id, farmer_id)
);

CREATE TABLE IF NOT EXISTS fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  village_id UUID REFERENCES villages(id) ON DELETE SET NULL,
  field_name TEXT NOT NULL,
  survey_number TEXT,
  area NUMERIC(10,2) NOT NULL CHECK (area > 0),
  area_unit TEXT NOT NULL DEFAULT 'acres' CHECK (area_unit IN ('acres','hectares','bigha','guntha')),
  area_acres NUMERIC(10,4),
  local_bigha_factor NUMERIC(10,4),
  crop_type TEXT,
  soil_type TEXT,
  location_notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('tractor','rotavator','cultivator','seed_drill','harvester','thresher','sprayer','plough','other')),
  brand TEXT,
  model TEXT,
  registration_number TEXT,
  description TEXT,
  purchase_date DATE,
  purchase_price NUMERIC(12,2) DEFAULT 0,
  hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (hourly_rate >= 0),
  daily_rate NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (daily_rate >= 0),
  per_acre_rate NUMERIC(10,2) DEFAULT 0 CHECK (per_acre_rate >= 0),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','rented','maintenance','breakdown','archived')),
  location TEXT,
  image_url TEXT,
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS operators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  mobile TEXT NOT NULL UNIQUE,
  alternate_mobile TEXT,
  address TEXT,
  profile_photo_url TEXT,
  experience_years INTEGER DEFAULT 0 CHECK (experience_years >= 0),
  skills TEXT[],
  equipment_expertise TEXT[],
  joining_date DATE DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','assigned','on_leave','inactive')),
  assigned_equipment_id UUID REFERENCES equipment(id) ON DELETE SET NULL,
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT UNIQUE NOT NULL,
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
  field_id UUID REFERENCES fields(id) ON DELETE SET NULL,
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
  start_datetime TIMESTAMPTZ NOT NULL,
  end_datetime TIMESTAMPTZ NOT NULL,
  duration_hours NUMERIC(8,2) NOT NULL CHECK (duration_hours > 0),
  area_to_cover NUMERIC(10,2) DEFAULT 0,
  area_unit TEXT DEFAULT 'acres',
  rental_charge NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (rental_charge >= 0),
  discount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  additional_charges NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (additional_charges >= 0),
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  advance_paid NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (advance_paid >= 0),
  balance_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (balance_amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled','ongoing','completed')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','partial','paid')),
  notes TEXT,
  created_by TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_datetime > start_datetime)
);

CREATE TABLE IF NOT EXISTS booking_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
  operator_id UUID REFERENCES operators(id) ON DELETE SET NULL,
  start_datetime TIMESTAMPTZ NOT NULL,
  end_datetime TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','active','completed','delayed','cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_datetime > start_datetime)
);

CREATE TABLE IF NOT EXISTS enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_code TEXT UNIQUE NOT NULL,
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  caller_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  village_id UUID REFERENCES villages(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'call' CHECK (source IN ('call','missed_call','whatsapp','walk_in','web','other')),
  equipment_interest TEXT,
  crop_type TEXT,
  area_acres NUMERIC(10,2) CHECK (area_acres IS NULL OR area_acres >= 0),
  follow_up_date DATE,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','follow_up','converted','closed')),
  converted_booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  village TEXT,
  equipment_interest TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','converted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_code TEXT UNIQUE NOT NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
  field_id UUID REFERENCES fields(id) ON DELETE SET NULL,
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
  operator_id UUID REFERENCES operators(id) ON DELETE SET NULL,
  job_date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_time TIME,
  end_time TIME,
  work_type TEXT NOT NULL,
  area_covered NUMERIC(10,2) DEFAULT 0,
  area_unit TEXT DEFAULT 'acres',
  operating_hours NUMERIC(8,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','in_progress','completed','delayed','cancelled')),
  charges NUMERIC(12,2) DEFAULT 0,
  additional_expenses NUMERIC(12,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  photo_type TEXT NOT NULL DEFAULT 'other' CHECK (photo_type IN ('before','after','other')),
  caption TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS small_tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  identification_number TEXT,
  total_quantity INTEGER NOT NULL DEFAULT 1 CHECK (total_quantity >= 0),
  available_quantity INTEGER NOT NULL DEFAULT 1 CHECK (available_quantity >= 0 AND available_quantity <= total_quantity),
  daily_rate NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (daily_rate >= 0),
  deposit_amount NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  condition TEXT NOT NULL DEFAULT 'good' CHECK (condition IN ('excellent','good','fair','damaged','maintenance')),
  image_url TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tool_rentals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_code TEXT UNIQUE NOT NULL,
  tool_id UUID NOT NULL REFERENCES small_tools(id) ON DELETE RESTRICT,
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  rental_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_return_date DATE NOT NULL,
  actual_return_date DATE,
  daily_rate NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_charge NUMERIC(12,2) NOT NULL DEFAULT 0,
  deposit_paid NUMERIC(12,2) NOT NULL DEFAULT 0,
  late_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  damage_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'rented' CHECK (status IN ('rented','returned','overdue','damaged')),
  damage_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS maintenance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL,
  service_date DATE NOT NULL DEFAULT CURRENT_DATE,
  next_service_date DATE,
  condition_after TEXT,
  vendor_or_mechanic TEXT,
  labour_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (labour_cost >= 0),
  spare_parts_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (spare_parts_cost >= 0),
  total_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_cost >= 0),
  notes TEXT,
  document_url TEXT,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('scheduled','in_progress','completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS breakdown_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  reported_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical')),
  issue_description TEXT NOT NULL,
  downtime_hours NUMERIC(8,2) DEFAULT 0,
  repair_status TEXT NOT NULL DEFAULT 'reported' CHECK (repair_status IN ('reported','diagnosing','repairing','resolved')),
  resolution_details TEXT,
  repair_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (repair_cost >= 0),
  resolved_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS spare_parts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  maintenance_id UUID REFERENCES maintenance_records(id) ON DELETE CASCADE,
  breakdown_id UUID REFERENCES breakdown_reports(id) ON DELETE CASCADE,
  part_name TEXT NOT NULL,
  part_number TEXT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_cost NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fuel_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_code TEXT UNIQUE NOT NULL,
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  quantity_litres NUMERIC(10,2) NOT NULL CHECK (quantity_litres > 0),
  total_cost NUMERIC(12,2) NOT NULL CHECK (total_cost > 0),
  cost_per_litre NUMERIC(10,2) GENERATED ALWAYS AS (ROUND((total_cost / NULLIF(quantity_litres, 0))::numeric, 2)) STORED,
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
  hour_meter_reading NUMERIC(10,2) CHECK (hour_meter_reading IS NULL OR hour_meter_reading >= 0),
  supplier_name TEXT,
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash','upi','bank_transfer','credit')),
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_by TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT UNIQUE NOT NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
  equipment_id UUID REFERENCES equipment(id) ON DELETE SET NULL,
  billing_mode TEXT NOT NULL DEFAULT 'hourly' CHECK (billing_mode IN ('hourly','area','flat')),
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  unit_label TEXT NOT NULL DEFAULT 'hours',
  unit_rate NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_rate >= 0),
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  additional_charges NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (additional_charges >= 0),
  discount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  balance_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (balance_amount >= 0),
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','partial','paid','void')),
  is_replacement BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_by TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_unique_active_job
  ON invoices(job_id) WHERE job_id IS NOT NULL AND status <> 'void' AND is_replacement = FALSE;

CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'hours',
  rate NUMERIC(12,2) NOT NULL DEFAULT 0,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_code TEXT,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  tool_rental_id UUID REFERENCES tool_rentals(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash','upi','bank_transfer','cheque')),
  reference_number TEXT,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  is_reversed BOOLEAN NOT NULL DEFAULT FALSE,
  reversal_reason TEXT,
  reversed_at TIMESTAMPTZ,
  created_by TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS farmer_ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('invoice','payment','adjustment','reversal','credit')),
  description TEXT NOT NULL,
  debit NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS operator_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_code TEXT UNIQUE NOT NULL,
  operator_id UUID NOT NULL REFERENCES operators(id) ON DELETE RESTRICT,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_jobs INTEGER NOT NULL DEFAULT 0,
  total_hours NUMERIC(10,2) NOT NULL DEFAULT 0,
  payable_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (payable_amount >= 0),
  paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  balance_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (balance_amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','partial','paid')),
  payment_date DATE,
  payment_method TEXT CHECK (payment_method IS NULL OR payment_method IN ('cash','upi','bank_transfer')),
  reference_number TEXT,
  notes TEXT,
  created_by TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS operator_payout_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_id UUID NOT NULL REFERENCES operator_payouts(id) ON DELETE CASCADE,
  job_id UUID UNIQUE NOT NULL REFERENCES jobs(id) ON DELETE RESTRICT,
  rate_type TEXT NOT NULL CHECK (rate_type IN ('hourly','per_job')),
  rate_applied NUMERIC(10,2) NOT NULL DEFAULT 0,
  hours_worked NUMERIC(8,2) NOT NULL DEFAULT 0,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subsidy_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_code TEXT UNIQUE NOT NULL,
  equipment_id UUID REFERENCES equipment(id) ON DELETE SET NULL,
  machine_name TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  serial_number TEXT,
  dealer_name TEXT,
  purchase_date DATE,
  purchase_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  eligible_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (eligible_amount >= 0),
  subsidy_percentage NUMERIC(5,2) NOT NULL DEFAULT 40.00 CHECK (subsidy_percentage >= 0 AND subsidy_percentage <= 100),
  estimated_subsidy_amount NUMERIC(14,2) GENERATED ALWAYS AS (ROUND((eligible_amount * subsidy_percentage / 100.0)::numeric, 2)) STORED,
  approved_amount NUMERIC(14,2) DEFAULT 0,
  received_amount NUMERIC(14,2) DEFAULT 0,
  received_date DATE,
  application_ref TEXT,
  department_scheme TEXT,
  submitted_date DATE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','documents_pending','ready_to_submit','submitted','under_review','additional_documents_required','approved','rejected','amount_received')),
  remarks TEXT,
  created_by TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system',
  category TEXT DEFAULT 'system',
  priority TEXT DEFAULT 'medium',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  link TEXT,
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  equipment_id UUID REFERENCES equipment(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  delivery_channel TEXT DEFAULT 'in_app',
  delivery_status TEXT DEFAULT 'delivered',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'hi',
  body_template TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name TEXT NOT NULL DEFAULT 'KrishiFleet OS',
  contact_phone TEXT,
  contact_email TEXT,
  address TEXT,
  currency_code TEXT NOT NULL DEFAULT 'INR',
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  tax_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  tax_label TEXT NOT NULL DEFAULT 'GST',
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  default_hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 1000.00,
  default_daily_rate NUMERIC(10,2) NOT NULL DEFAULT 300.00,
  notify_booking_events BOOLEAN NOT NULL DEFAULT TRUE,
  notify_payment_events BOOLEAN NOT NULL DEFAULT TRUE,
  notify_maintenance_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_key TEXT UNIQUE NOT NULL,
  service_name TEXT NOT NULL,
  billing_unit TEXT NOT NULL CHECK (billing_unit IN ('hour','acre','day')),
  rate_amount NUMERIC(10,2) NOT NULL CHECK (rate_amount >= 0),
  deposit_amount NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  gst_applicable BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tractor_emis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  lender_name TEXT NOT NULL,
  loan_account_ref TEXT,
  emi_amount NUMERIC(12,2) NOT NULL CHECK (emi_amount > 0),
  due_date DATE NOT NULL,
  paid_date DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','overdue')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS village_travel_buffers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_village_id UUID NOT NULL REFERENCES villages(id) ON DELETE CASCADE,
  to_village_id UUID NOT NULL REFERENCES villages(id) ON DELETE CASCADE,
  travel_minutes INTEGER NOT NULL DEFAULT 30 CHECK (travel_minutes >= 0),
  distance_km NUMERIC(6,2),
  UNIQUE(from_village_id, to_village_id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  action TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed Defaults
INSERT INTO business_settings (business_name, tax_enabled, tax_rate)
SELECT 'KrishiFleet OS', FALSE, 0.00
WHERE NOT EXISTS (SELECT 1 FROM business_settings);

INSERT INTO service_rates (service_key, service_name, billing_unit, rate_amount, deposit_amount, gst_applicable)
VALUES
  ('tractor_rotavator', 'Tractor + Rotavator', 'hour', 1000.00, 0.00, FALSE),
  ('seed_drill', 'Seed Drill', 'acre', 900.00, 0.00, FALSE),
  ('combine_harvester', 'Combine Harvester', 'acre', 2000.00, 0.00, FALSE),
  ('small_tools', 'Small Tools', 'day', 300.00, 1000.00, FALSE)
ON CONFLICT (service_key) DO NOTHING;

INSERT INTO notification_templates (template_key, title, category, language, body_template)
VALUES
  ('booking_confirmed_hi', 'बुकिंग पुष्टि (Booking Confirmation)', 'hindi_message', 'hi',
   'नमस्ते {{farmer_name}} जी, आपकी बुकिंग ({{booking_code}}) {{equipment_name}} के लिए दिनांक {{date}} को कन्फर्म हो गई है।'),
  ('payment_reminder_hi', 'बकाया भुगतान सूचना (Payment Reminder)', 'payment', 'hi',
   'नमस्ते {{farmer_name}} जी, बिल {{invoice_number}} के अंतर्गत ₹{{pending_amount}} राशि बकाया है। कृपया Cash या UPI से भुगतान करें।')
ON CONFLICT (template_key) DO NOTHING;
