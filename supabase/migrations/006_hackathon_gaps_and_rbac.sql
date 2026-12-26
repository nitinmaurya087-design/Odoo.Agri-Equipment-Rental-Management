-- Extension Migration 006: Hackathon Gaps (Farmer Groups, Enquiries, Travel Buffers, Tractor EMIs, RBAC Helper)
-- Safe forward migration — preserves all existing tables and data.

-- 1. Role Helper Function (foundation for least-privilege RBAC)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 2. Farmer Groups (Sarpanch / Group Bookings & Group Discounts)
CREATE TABLE IF NOT EXISTS public.farmer_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  village_id UUID REFERENCES public.villages(id) ON DELETE SET NULL,
  leader_farmer_id UUID REFERENCES public.farmers(id) ON DELETE SET NULL,
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (discount_percent >= 0 AND discount_percent <= 50),
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farmer_group_members (
  group_id UUID NOT NULL REFERENCES public.farmer_groups(id) ON DELETE CASCADE,
  farmer_id UUID NOT NULL REFERENCES public.farmers(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (group_id, farmer_id)
);

-- 3. Dedicated Enquiries (Call / Missed-Call / WhatsApp / Walk-in)
CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  enquiry_code TEXT UNIQUE NOT NULL,
  farmer_id UUID REFERENCES public.farmers(id) ON DELETE SET NULL,
  caller_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  village_id UUID REFERENCES public.villages(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'call' CHECK (source IN ('call', 'missed_call', 'whatsapp', 'walk_in', 'web', 'other')),
  equipment_interest TEXT,
  crop_type TEXT,
  area_acres NUMERIC(10, 2) CHECK (area_acres IS NULL OR area_acres >= 0),
  follow_up_date DATE,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'follow_up', 'converted', 'closed')),
  converted_booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Village Travel Buffers (Inter-village scheduling buffer minutes)
CREATE TABLE IF NOT EXISTS public.village_travel_buffers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_village_id UUID NOT NULL REFERENCES public.villages(id) ON DELETE CASCADE,
  to_village_id UUID NOT NULL REFERENCES public.villages(id) ON DELETE CASCADE,
  travel_minutes INTEGER NOT NULL DEFAULT 30 CHECK (travel_minutes >= 0),
  distance_km NUMERIC(6, 2) CHECK (distance_km IS NULL OR distance_km >= 0),
  UNIQUE(from_village_id, to_village_id)
);

-- 5. Tractor EMI Tracking
CREATE TABLE IF NOT EXISTS public.tractor_emis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
  lender_name TEXT NOT NULL,
  loan_account_ref TEXT,
  emi_amount NUMERIC(12, 2) NOT NULL CHECK (emi_amount > 0),
  due_date DATE NOT NULL,
  paid_date DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status ON public.enquiries(status);
CREATE INDEX IF NOT EXISTS idx_enquiries_followup ON public.enquiries(follow_up_date);
CREATE INDEX IF NOT EXISTS idx_emis_equipment ON public.tractor_emis(equipment_id);
CREATE INDEX IF NOT EXISTS idx_emis_due ON public.tractor_emis(due_date);

-- RLS Policies
ALTER TABLE public.farmer_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.village_travel_buffers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tractor_emis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated full access farmer_groups" ON public.farmer_groups FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access farmer_group_members" ON public.farmer_group_members FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access enquiries" ON public.enquiries FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access travel_buffers" ON public.village_travel_buffers FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access tractor_emis" ON public.tractor_emis FOR ALL TO authenticated USING (true) WITH CHECK (true);
