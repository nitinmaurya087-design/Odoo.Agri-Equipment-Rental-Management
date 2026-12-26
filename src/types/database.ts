export type UserRole = 'admin' | 'staff'

export interface Profile {
  id: string
  full_name: string
  email: string
  phone?: string | null
  role: UserRole
  avatar_url?: string | null
  created_at: string
  updated_at: string
}

export interface Village {
  id: string
  name: string
  taluka?: string | null
  district: string
  state: string
  pincode?: string | null
  notes?: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
}

export interface Farmer {
  id: string
  farmer_code: string
  full_name: string
  mobile: string
  alternate_mobile?: string | null
  address?: string | null
  village_id?: string | null
  district?: string | null
  state?: string | null
  id_type?: string | null
  id_number?: string | null
  profile_photo_url?: string | null
  notes?: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
  village?: Village | null
}

export type AreaUnit = 'acres' | 'hectares' | 'bigha' | 'guntha'

export interface Field {
  id: string
  farmer_id: string
  village_id?: string | null
  field_name: string
  survey_number?: string | null
  area: number
  area_unit: AreaUnit
  crop_type?: string | null
  soil_type?: string | null
  location_notes?: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
  farmer?: Farmer | null
  village?: Village | null
}

export type EquipmentCategory =
  | 'tractor'
  | 'rotavator'
  | 'cultivator'
  | 'seed_drill'
  | 'harvester'
  | 'thresher'
  | 'sprayer'
  | 'plough'
  | 'other'

export type EquipmentStatus = 'available' | 'rented' | 'maintenance' | 'breakdown' | 'archived'

export interface Equipment {
  id: string
  equipment_code: string
  name: string
  category: EquipmentCategory
  brand?: string | null
  model?: string | null
  registration_number?: string | null
  description?: string | null
  purchase_date?: string | null
  purchase_price?: number | null
  hourly_rate: number
  daily_rate: number
  per_acre_rate?: number | null
  status: EquipmentStatus
  location?: string | null
  image_url?: string | null
  notes?: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
}

export type OperatorStatus = 'available' | 'assigned' | 'on_leave' | 'inactive'

export interface Operator {
  id: string
  operator_code: string
  full_name: string
  mobile: string
  alternate_mobile?: string | null
  address?: string | null
  profile_photo_url?: string | null
  experience_years: number
  skills?: string[] | null
  equipment_expertise?: string[] | null
  joining_date?: string | null
  status: OperatorStatus
  assigned_equipment_id?: string | null
  notes?: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
}

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'ongoing' | 'completed'
export type PaymentStatus = 'unpaid' | 'partial' | 'paid'

export interface Booking {
  id: string
  booking_code: string
  farmer_id: string
  field_id?: string | null
  equipment_id: string
  start_datetime: string
  end_datetime: string
  duration_hours: number
  area_to_cover?: number | null
  area_unit?: string | null
  rental_charge: number
  discount: number
  additional_charges: number
  total_amount: number
  advance_paid: number
  balance_amount: number
  status: BookingStatus
  payment_status: PaymentStatus
  notes?: string | null
  created_at: string
  updated_at: string
  farmer?: Farmer | null
  field?: Field | null
  equipment?: Equipment | null
}

export interface BookingAllocation {
  id: string
  booking_id: string
  equipment_id: string
  operator_id?: string | null
  start_datetime: string
  end_datetime: string
  status: 'scheduled' | 'active' | 'completed' | 'delayed' | 'cancelled'
  notes?: string | null
  created_at: string
  booking?: Booking | null
  equipment?: Equipment | null
  operator?: Operator | null
}

export interface Job {
  id: string
  job_code: string
  booking_id?: string | null
  farmer_id: string
  field_id?: string | null
  equipment_id: string
  operator_id?: string | null
  job_date: string
  start_time?: string | null
  end_time?: string | null
  work_type: string
  area_covered?: number | null
  area_unit?: string | null
  operating_hours?: number | null
  status: 'scheduled' | 'in_progress' | 'completed' | 'delayed' | 'cancelled'
  charges?: number | null
  additional_expenses?: number | null
  notes?: string | null
  created_at: string
  farmer?: Farmer | null
  field?: Field | null
  equipment?: Equipment | null
  operator?: Operator | null
}

export interface SmallTool {
  id: string
  tool_code: string
  name: string
  category: string
  identification_number?: string | null
  total_quantity: number
  available_quantity: number
  daily_rate: number
  deposit_amount: number
  condition: 'excellent' | 'good' | 'fair' | 'damaged' | 'maintenance'
  image_url?: string | null
  description?: string | null
  status: 'active' | 'archived'
  created_at: string
}

export interface ToolRental {
  id: string
  rental_code: string
  tool_id: string
  farmer_id: string
  quantity: number
  rental_date: string
  expected_return_date: string
  actual_return_date?: string | null
  daily_rate: number
  total_charge: number
  deposit_paid: number
  late_fee: number
  damage_fee: number
  status: 'rented' | 'returned' | 'overdue' | 'damaged'
  damage_notes?: string | null
  created_at: string
  tool?: SmallTool | null
  farmer?: Farmer | null
}

export interface MaintenanceRecord {
  id: string
  equipment_id: string
  service_type: string
  service_date: string
  next_service_date?: string | null
  condition_after?: string | null
  vendor_or_mechanic?: string | null
  labour_cost: number
  spare_parts_cost: number
  total_cost: number
  notes?: string | null
  status: 'scheduled' | 'in_progress' | 'completed'
  created_at: string
  equipment?: Equipment | null
}

export interface BreakdownReport {
  id: string
  equipment_id: string
  reported_date: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  issue_description: string
  downtime_hours?: number | null
  repair_status: 'reported' | 'diagnosing' | 'repairing' | 'resolved'
  resolution_details?: string | null
  repair_cost: number
  resolved_date?: string | null
  created_at: string
  equipment?: Equipment | null
}

export interface NotificationItem {
  id: string
  title: string
  message: string
  type: 'booking' | 'maintenance' | 'breakdown' | 'payment' | 'tool_overdue' | 'system'
  category?: string | null
  priority?: 'low' | 'medium' | 'high' | 'critical'
  is_read: boolean
  link?: string | null
  farmer_id?: string | null
  booking_id?: string | null
  equipment_id?: string | null
  invoice_id?: string | null
  delivery_channel?: string | null
  delivery_status?: string | null
  created_at: string
}

export interface FuelEntry {
  id: string
  entry_code: string
  equipment_id: string
  job_id?: string | null
  quantity_litres: number
  total_cost: number
  cost_per_litre?: number | null
  purchase_date: string
  hour_meter_reading?: number | null
  supplier_name?: string | null
  payment_method: 'cash' | 'upi' | 'bank_transfer' | 'credit'
  notes?: string | null
  is_archived: boolean
  created_at: string
  equipment?: { id: string; name: string; equipment_code?: string } | null
  job?: { id: string; job_code: string; work_type?: string; operating_hours?: number | null } | null
}

export interface Invoice {
  id: string
  invoice_number: string
  booking_id?: string | null
  job_id?: string | null
  farmer_id: string
  equipment_id?: string | null
  billing_mode: 'hourly' | 'area' | 'flat'
  quantity: number
  unit_label: string
  unit_rate: number
  subtotal: number
  additional_charges: number
  discount: number
  total_amount: number
  paid_amount: number
  balance_amount: number
  invoice_date: string
  due_date?: string | null
  status: 'unpaid' | 'partial' | 'paid' | 'void'
  is_replacement: boolean
  notes?: string | null
  created_at: string
  farmer?: { id: string; full_name: string; mobile?: string; village_id?: string | null } | null
  equipment?: { id: string; name: string } | null
  job?: { id: string; job_code: string; work_type?: string } | null
  booking?: { id: string; booking_code: string } | null
}

export interface PaymentRecord {
  id: string
  payment_code?: string | null
  booking_id?: string | null
  tool_rental_id?: string | null
  invoice_id?: string | null
  farmer_id: string
  amount: number
  payment_method: 'cash' | 'upi' | 'bank_transfer' | 'cheque'
  reference_number?: string | null
  payment_date: string
  notes?: string | null
  is_reversed?: boolean
  reversal_reason?: string | null
  reversed_at?: string | null
  created_at: string
  farmer?: { id: string; full_name: string; mobile?: string } | null
  invoice?: { id: string; invoice_number: string } | null
}

export interface FarmerLedgerEntry {
  id: string
  farmer_id: string
  invoice_id?: string | null
  payment_id?: string | null
  entry_type: 'invoice' | 'payment' | 'adjustment' | 'reversal' | 'credit'
  description: string
  debit: number
  credit: number
  entry_date: string
  created_at: string
  farmer?: { id: string; full_name: string } | null
}

export interface OperatorPayoutRule {
  id: string
  operator_id: string
  rate_type: 'hourly' | 'per_job'
  rate_amount: number
  effective_from: string
  is_active: boolean
  notes?: string | null
  operator?: { id: string; full_name: string } | null
}

export interface OperatorPayout {
  id: string
  payout_code: string
  operator_id: string
  period_start: string
  period_end: string
  total_jobs: number
  total_hours: number
  payable_amount: number
  paid_amount: number
  balance_amount: number
  status: 'pending' | 'approved' | 'partial' | 'paid'
  payment_date?: string | null
  payment_method?: 'cash' | 'upi' | 'bank_transfer' | null
  reference_number?: string | null
  notes?: string | null
  created_at: string
  operator?: { id: string; full_name: string; operator_code?: string } | null
}

export interface SubsidyApplication {
  id: string
  application_code: string
  equipment_id?: string | null
  machine_name: string
  brand?: string | null
  model?: string | null
  serial_number?: string | null
  dealer_name?: string | null
  purchase_date?: string | null
  purchase_price: number
  eligible_amount: number
  subsidy_percentage: number
  estimated_subsidy_amount?: number | null
  approved_amount?: number | null
  received_amount?: number | null
  received_date?: string | null
  application_ref?: string | null
  department_scheme?: string | null
  submitted_date?: string | null
  status:
    | 'draft'
    | 'documents_pending'
    | 'ready_to_submit'
    | 'submitted'
    | 'under_review'
    | 'additional_documents_required'
    | 'approved'
    | 'rejected'
    | 'amount_received'
  remarks?: string | null
  created_at: string
}

export interface SubsidyDocument {
  id: string
  application_id: string
  document_type: string
  file_name: string
  file_url: string
  uploaded_at: string
}

export interface NotificationTemplate {
  id: string
  template_key: string
  title: string
  category: string
  language: 'en' | 'hi'
  body_template: string
  is_active: boolean
  updated_at: string
}

export interface StrawReaperFollowup {
  id: string
  farmer_id: string
  last_booking_id?: string | null
  last_booking_date?: string | null
  follow_up_status: 'pending' | 'contacted' | 'booked' | 'declined'
  next_follow_up_date?: string | null
  outcome_notes?: string | null
  farmer?: { id: string; full_name: string; mobile?: string } | null
}
