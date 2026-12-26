-- Agri Equipment Rental Management System - Initial PostgreSQL Schema
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Villages
CREATE TABLE IF NOT EXISTS public.villages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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

-- 3. Farmers
CREATE TABLE IF NOT EXISTS public.farmers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farmer_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  mobile TEXT NOT NULL UNIQUE,
  alternate_mobile TEXT,
  address TEXT,
  village_id UUID REFERENCES public.villages(id) ON DELETE SET NULL,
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

-- 4. Fields
CREATE TABLE IF NOT EXISTS public.fields (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farmer_id UUID NOT NULL REFERENCES public.farmers(id) ON DELETE CASCADE,
  village_id UUID REFERENCES public.villages(id) ON DELETE SET NULL,
  field_name TEXT NOT NULL,
  survey_number TEXT,
  area NUMERIC(10, 2) NOT NULL CHECK (area > 0),
  area_unit TEXT NOT NULL DEFAULT 'acres' CHECK (area_unit IN ('acres', 'hectares', 'bigha', 'guntha')),
  crop_type TEXT,
  soil_type TEXT,
  location_notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Equipment
CREATE TABLE IF NOT EXISTS public.equipment (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  equipment_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('tractor', 'rotavator', 'cultivator', 'seed_drill', 'harvester', 'thresher', 'sprayer', 'plough', 'other')),
  brand TEXT,
  model TEXT,
  registration_number TEXT,
  description TEXT,
  purchase_date DATE,
  purchase_price NUMERIC(12, 2) DEFAULT 0,
  hourly_rate NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (hourly_rate >= 0),
  daily_rate NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (daily_rate >= 0),
  per_acre_rate NUMERIC(10, 2) DEFAULT 0 CHECK (per_acre_rate >= 0),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'rented', 'maintenance', 'breakdown', 'archived')),
  location TEXT,
  image_url TEXT,
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Operators
CREATE TABLE IF NOT EXISTS public.operators (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'assigned', 'on_leave', 'inactive')),
  assigned_equipment_id UUID REFERENCES public.equipment(id) ON DELETE SET NULL,
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_code TEXT UNIQUE NOT NULL,
  farmer_id UUID NOT NULL REFERENCES public.farmers(id) ON DELETE RESTRICT,
  field_id UUID REFERENCES public.fields(id) ON DELETE SET NULL,
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE RESTRICT,
  start_datetime TIMESTAMPTZ NOT NULL,
  end_datetime TIMESTAMPTZ NOT NULL,
  duration_hours NUMERIC(8, 2) NOT NULL CHECK (duration_hours > 0),
  area_to_cover NUMERIC(10, 2) DEFAULT 0,
  area_unit TEXT DEFAULT 'acres',
  rental_charge NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (rental_charge >= 0),
  discount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  additional_charges NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (additional_charges >= 0),
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  advance_paid NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (advance_paid >= 0),
  balance_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (balance_amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'ongoing', 'completed')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'partial', 'paid')),
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_datetime > start_datetime)
);

-- 8. Booking Allocations (Scheduling)
CREATE TABLE IF NOT EXISTS public.booking_allocations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE RESTRICT,
  operator_id UUID REFERENCES public.operators(id) ON DELETE SET NULL,
  start_datetime TIMESTAMPTZ NOT NULL,
  end_datetime TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'active', 'completed', 'delayed', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_datetime > start_datetime)
);

-- 9. Jobs & Field Work
CREATE TABLE IF NOT EXISTS public.jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_code TEXT UNIQUE NOT NULL,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  farmer_id UUID NOT NULL REFERENCES public.farmers(id) ON DELETE RESTRICT,
  field_id UUID REFERENCES public.fields(id) ON DELETE SET NULL,
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE RESTRICT,
  operator_id UUID REFERENCES public.operators(id) ON DELETE SET NULL,
  job_date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_time TIME,
  end_time TIME,
  work_type TEXT NOT NULL,
  area_covered NUMERIC(10, 2) DEFAULT 0,
  area_unit TEXT DEFAULT 'acres',
  operating_hours NUMERIC(8, 2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'delayed', 'cancelled')),
  charges NUMERIC(12, 2) DEFAULT 0,
  additional_expenses NUMERIC(12, 2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Job Photos
CREATE TABLE IF NOT EXISTS public.job_photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  photo_type TEXT NOT NULL DEFAULT 'other' CHECK (photo_type IN ('before', 'after', 'other')),
  caption TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Small Tools Inventory
CREATE TABLE IF NOT EXISTS public.small_tools (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tool_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  identification_number TEXT,
  total_quantity INTEGER NOT NULL DEFAULT 1 CHECK (total_quantity >= 0),
  available_quantity INTEGER NOT NULL DEFAULT 1 CHECK (available_quantity >= 0 AND available_quantity <= total_quantity),
  daily_rate NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (daily_rate >= 0),
  deposit_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  condition TEXT NOT NULL DEFAULT 'good' CHECK (condition IN ('excellent', 'good', 'fair', 'damaged', 'maintenance')),
  image_url TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Small Tool Rentals
CREATE TABLE IF NOT EXISTS public.tool_rentals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rental_code TEXT UNIQUE NOT NULL,
  tool_id UUID NOT NULL REFERENCES public.small_tools(id) ON DELETE RESTRICT,
  farmer_id UUID NOT NULL REFERENCES public.farmers(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  rental_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_return_date DATE NOT NULL,
  actual_return_date DATE,
  daily_rate NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_charge NUMERIC(12, 2) NOT NULL DEFAULT 0,
  deposit_paid NUMERIC(12, 2) NOT NULL DEFAULT 0,
  late_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  damage_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'rented' CHECK (status IN ('rented', 'returned', 'overdue', 'damaged')),
  damage_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Maintenance Records
CREATE TABLE IF NOT EXISTS public.maintenance_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL,
  service_date DATE NOT NULL DEFAULT CURRENT_DATE,
  next_service_date DATE,
  condition_after TEXT,
  vendor_or_mechanic TEXT,
  labour_cost NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (labour_cost >= 0),
  spare_parts_cost NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (spare_parts_cost >= 0),
  total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_cost >= 0),
  notes TEXT,
  document_url TEXT,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('scheduled', 'in_progress', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Breakdown Reports
CREATE TABLE IF NOT EXISTS public.breakdown_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
  reported_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  issue_description TEXT NOT NULL,
  downtime_hours NUMERIC(8, 2) DEFAULT 0,
  repair_status TEXT NOT NULL DEFAULT 'reported' CHECK (repair_status IN ('reported', 'diagnosing', 'repairing', 'resolved')),
  resolution_details TEXT,
  repair_cost NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (repair_cost >= 0),
  resolved_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Spare Parts
CREATE TABLE IF NOT EXISTS public.spare_parts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  maintenance_id UUID REFERENCES public.maintenance_records(id) ON DELETE CASCADE,
  breakdown_id UUID REFERENCES public.breakdown_reports(id) ON DELETE CASCADE,
  part_name TEXT NOT NULL,
  part_number TEXT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  tool_rental_id UUID REFERENCES public.tool_rentals(id) ON DELETE SET NULL,
  farmer_id UUID NOT NULL REFERENCES public.farmers(id) ON DELETE RESTRICT,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'cheque')),
  reference_number TEXT,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system' CHECK (type IN ('booking', 'maintenance', 'breakdown', 'payment', 'tool_overdue', 'system')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. Public Inquiries (from Marketing Site)
CREATE TABLE IF NOT EXISTS public.public_inquiries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  village TEXT,
  equipment_interest TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'converted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_farmers_village ON public.farmers(village_id);
CREATE INDEX IF NOT EXISTS idx_farmers_mobile ON public.farmers(mobile);
CREATE INDEX IF NOT EXISTS idx_fields_farmer ON public.fields(farmer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_farmer ON public.bookings(farmer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_equipment ON public.bookings(equipment_id);
CREATE INDEX IF NOT EXISTS idx_bookings_dates ON public.bookings(start_datetime, end_datetime);
CREATE INDEX IF NOT EXISTS idx_allocations_equipment ON public.booking_allocations(equipment_id, start_datetime, end_datetime);
CREATE INDEX IF NOT EXISTS idx_allocations_operator ON public.booking_allocations(operator_id, start_datetime, end_datetime);
CREATE INDEX IF NOT EXISTS idx_jobs_booking ON public.jobs(booking_id);
CREATE INDEX IF NOT EXISTS idx_tool_rentals_tool ON public.tool_rentals(tool_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_equipment ON public.maintenance_records(equipment_id);
CREATE INDEX IF NOT EXISTS idx_breakdowns_equipment ON public.breakdown_reports(equipment_id);
CREATE INDEX IF NOT EXISTS idx_payments_farmer ON public.payments(farmer_id);

-- Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.villages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.small_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tool_rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.breakdown_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spare_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_inquiries ENABLE ROW LEVEL SECURITY;

-- Policies: Authenticated users (admin/staff) can read & write operational tables
CREATE POLICY "Authenticated read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE POLICY "Authenticated full access villages" ON public.villages FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access farmers" ON public.farmers FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access fields" ON public.fields FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access equipment" ON public.equipment FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Public read equipment" ON public.equipment FOR SELECT TO anon USING (is_archived = FALSE);
CREATE POLICY "Authenticated full access operators" ON public.operators FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access bookings" ON public.bookings FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access allocations" ON public.booking_allocations FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access jobs" ON public.jobs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access job_photos" ON public.job_photos FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access small_tools" ON public.small_tools FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access tool_rentals" ON public.tool_rentals FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access maintenance" ON public.maintenance_records FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access breakdowns" ON public.breakdown_reports FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access spare_parts" ON public.spare_parts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access payments" ON public.payments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access notifications" ON public.notifications FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Anon insert public_inquiries" ON public.public_inquiries FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Authenticated read public_inquiries" ON public.public_inquiries FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated update public_inquiries" ON public.public_inquiries FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- Trigger for auto-creating profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'staff')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
