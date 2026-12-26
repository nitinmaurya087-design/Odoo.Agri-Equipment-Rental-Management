-- Extension Migration 002: Modules 11 to 17
-- Fuel/Diesel, Billing & Invoices (GST-free), Payments & Farmer Ledger,
-- Operator Payouts, Subsidy Tracking, Straw Reaper Follow-ups, Notifications & Templates

-- 1. Fuel / Diesel Entries (Page 11)
CREATE TABLE IF NOT EXISTS public.fuel_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entry_code TEXT UNIQUE NOT NULL,
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE RESTRICT,
  job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  quantity_litres NUMERIC(10, 2) NOT NULL CHECK (quantity_litres > 0),
  total_cost NUMERIC(12, 2) NOT NULL CHECK (total_cost > 0),
  cost_per_litre NUMERIC(10, 2) GENERATED ALWAYS AS (ROUND((total_cost / NULLIF(quantity_litres, 0))::numeric, 2)) STORED,
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
  hour_meter_reading NUMERIC(10, 2) CHECK (hour_meter_reading IS NULL OR hour_meter_reading >= 0),
  supplier_name TEXT,
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'credit')),
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Invoices (Page 12 - GST-free)
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number TEXT UNIQUE NOT NULL,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  farmer_id UUID NOT NULL REFERENCES public.farmers(id) ON DELETE RESTRICT,
  equipment_id UUID REFERENCES public.equipment(id) ON DELETE SET NULL,
  billing_mode TEXT NOT NULL DEFAULT 'hourly' CHECK (billing_mode IN ('hourly', 'area', 'flat')),
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  unit_label TEXT NOT NULL DEFAULT 'hours',
  unit_rate NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (unit_rate >= 0),
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  additional_charges NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (additional_charges >= 0),
  discount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  balance_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (balance_amount >= 0),
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid', 'void')),
  is_replacement BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate active invoices for the same job
CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_unique_active_job
  ON public.invoices(job_id)
  WHERE job_id IS NOT NULL AND status <> 'void' AND is_replacement = FALSE;

-- 3. Invoice Line Items
CREATE TABLE IF NOT EXISTS public.invoice_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'hours',
  rate NUMERIC(12, 2) NOT NULL DEFAULT 0,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Extend Payments table for invoice linking & reversal audit (Page 13)
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS payment_code TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS is_reversed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS reversal_reason TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS reversed_at TIMESTAMPTZ;

-- 5. Farmer Ledger Entries (Auditable Chronological Ledger - Page 13)
CREATE TABLE IF NOT EXISTS public.farmer_ledger_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farmer_id UUID NOT NULL REFERENCES public.farmers(id) ON DELETE RESTRICT,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('invoice', 'payment', 'adjustment', 'reversal', 'credit')),
  description TEXT NOT NULL,
  debit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Operator Payout Rules (Page 14)
CREATE TABLE IF NOT EXISTS public.operator_payout_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  operator_id UUID NOT NULL REFERENCES public.operators(id) ON DELETE CASCADE,
  rate_type TEXT NOT NULL DEFAULT 'hourly' CHECK (rate_type IN ('hourly', 'per_job')),
  rate_amount NUMERIC(10, 2) NOT NULL CHECK (rate_amount >= 0),
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Operator Payouts (Page 14)
CREATE TABLE IF NOT EXISTS public.operator_payouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payout_code TEXT UNIQUE NOT NULL,
  operator_id UUID NOT NULL REFERENCES public.operators(id) ON DELETE RESTRICT,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_jobs INTEGER NOT NULL DEFAULT 0,
  total_hours NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payable_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (payable_amount >= 0),
  paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  balance_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (balance_amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'partial', 'paid')),
  payment_date DATE,
  payment_method TEXT CHECK (payment_method IS NULL OR payment_method IN ('cash', 'upi', 'bank_transfer')),
  reference_number TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Operator Payout Items (Prevent double paying the same job!)
CREATE TABLE IF NOT EXISTS public.operator_payout_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payout_id UUID NOT NULL REFERENCES public.operator_payouts(id) ON DELETE CASCADE,
  job_id UUID UNIQUE NOT NULL REFERENCES public.jobs(id) ON DELETE RESTRICT,
  rate_type TEXT NOT NULL CHECK (rate_type IN ('hourly', 'per_job')),
  rate_applied NUMERIC(10, 2) NOT NULL DEFAULT 0,
  hours_worked NUMERIC(8, 2) NOT NULL DEFAULT 0,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Subsidy Applications (Page 15)
CREATE TABLE IF NOT EXISTS public.subsidy_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  application_code TEXT UNIQUE NOT NULL,
  equipment_id UUID REFERENCES public.equipment(id) ON DELETE SET NULL,
  machine_name TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  serial_number TEXT,
  dealer_name TEXT,
  purchase_date DATE,
  purchase_price NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  eligible_amount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (eligible_amount >= 0),
  subsidy_percentage NUMERIC(5, 2) NOT NULL DEFAULT 40.00 CHECK (subsidy_percentage >= 0 AND subsidy_percentage <= 100),
  estimated_subsidy_amount NUMERIC(14, 2) GENERATED ALWAYS AS (ROUND((eligible_amount * subsidy_percentage / 100.0)::numeric, 2)) STORED,
  approved_amount NUMERIC(14, 2) DEFAULT 0 CHECK (approved_amount IS NULL OR approved_amount >= 0),
  received_amount NUMERIC(14, 2) DEFAULT 0 CHECK (received_amount IS NULL OR received_amount >= 0),
  received_date DATE,
  application_ref TEXT,
  department_scheme TEXT,
  submitted_date DATE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft',
    'documents_pending',
    'ready_to_submit',
    'submitted',
    'under_review',
    'additional_documents_required',
    'approved',
    'rejected',
    'amount_received'
  )),
  remarks TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Subsidy Documents (Page 15)
CREATE TABLE IF NOT EXISTS public.subsidy_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  application_id UUID NOT NULL REFERENCES public.subsidy_applications(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Straw Reaper Follow-ups (Page 16)
CREATE TABLE IF NOT EXISTS public.straw_reaper_followups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farmer_id UUID NOT NULL REFERENCES public.farmers(id) ON DELETE CASCADE,
  last_booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  last_booking_date DATE,
  follow_up_status TEXT NOT NULL DEFAULT 'pending' CHECK (follow_up_status IN ('pending', 'contacted', 'booked', 'declined')),
  next_follow_up_date DATE,
  outcome_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(farmer_id, last_booking_id)
);

-- 12. Notification Templates (Hindi & English - Page 17)
CREATE TABLE IF NOT EXISTS public.notification_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  template_key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('booking', 'maintenance', 'breakdown', 'payment', 'tool_overdue', 'hindi_message', 'affected_farmer', 'system')),
  language TEXT NOT NULL DEFAULT 'hi' CHECK (language IN ('en', 'hi')),
  body_template TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Extend Notifications table (Page 17)
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'system';
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical'));
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS farmer_id UUID REFERENCES public.farmers(id) ON DELETE SET NULL;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS equipment_id UUID REFERENCES public.equipment(id) ON DELETE SET NULL;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS delivery_channel TEXT DEFAULT 'in_app';
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS delivery_status TEXT DEFAULT 'delivered';

-- Seed default configurable Hindi & English templates
INSERT INTO public.notification_templates (template_key, title, category, language, body_template)
VALUES
  ('booking_confirmed_hi', 'बुकिंग पुष्टि (Booking Confirmation)', 'hindi_message', 'hi',
   'नमस्ते {{farmer_name}} जी, आपकी बुकिंग ({{booking_code}}) {{equipment_name}} के लिए दिनांक {{date}} को कन्फर्म हो गई है। कृपया समय पर खेत पर उपलब्ध रहें। धन्यवाद।'),
  ('payment_reminder_hi', 'बकाया भुगतान सूचना (Payment Reminder)', 'payment', 'hi',
   'नमस्ते {{farmer_name}} जी, आपके खाते में बिल {{invoice_number}} के अंतर्गत ₹{{pending_amount}} राशि बकाया है। कृपया जल्द ही Cash या UPI द्वारा भुगतान करें। धन्यवाद।'),
  ('breakdown_affected_hi', 'मशीन खराबी सूचना (Affected Farmer Alert)', 'affected_farmer', 'hi',
   'नमस्ते {{farmer_name}} जी, तकनीकी खराबी के कारण {{equipment_name}} अस्थायी रूप से उपलब्ध नहीं है। आपकी बुकिंग ({{booking_code}}) के नए समय के लिए हमारी टीम शीघ्र संपर्क करेगी।'),
  ('payment_reminder_en', 'Payment Reminder (English)', 'payment', 'en',
   'Hello {{farmer_name}}, a balance of ₹{{pending_amount}} is pending against invoice {{invoice_number}}. Please clear the dues via Cash or UPI at your earliest convenience.')
ON CONFLICT (template_key) DO NOTHING;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_fuel_equipment ON public.fuel_entries(equipment_id);
CREATE INDEX IF NOT EXISTS idx_fuel_job ON public.fuel_entries(job_id);
CREATE INDEX IF NOT EXISTS idx_fuel_date ON public.fuel_entries(purchase_date);
CREATE INDEX IF NOT EXISTS idx_invoices_farmer ON public.invoices(farmer_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(status);
CREATE INDEX IF NOT EXISTS idx_ledger_farmer ON public.farmer_ledger_entries(farmer_id, entry_date);
CREATE INDEX IF NOT EXISTS idx_payouts_operator ON public.operator_payouts(operator_id);
CREATE INDEX IF NOT EXISTS idx_subsidy_status ON public.subsidy_applications(status);

-- RLS Policies
ALTER TABLE public.fuel_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operator_payout_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operator_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operator_payout_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subsidy_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subsidy_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.straw_reaper_followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated full access fuel_entries" ON public.fuel_entries FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access invoices" ON public.invoices FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access invoice_items" ON public.invoice_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access ledger" ON public.farmer_ledger_entries FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access payout_rules" ON public.operator_payout_rules FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access payouts" ON public.operator_payouts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access payout_items" ON public.operator_payout_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access subsidy_apps" ON public.subsidy_applications FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access subsidy_docs" ON public.subsidy_documents FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access sr_followups" ON public.straw_reaper_followups FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access notif_templates" ON public.notification_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);
