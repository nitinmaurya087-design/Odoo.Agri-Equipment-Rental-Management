export interface DemoFarmer {
  id: string
  code: string
  name: string
  phone: string
  village: string
  district: string
  landAreaAcres: number
  primaryCrop: string
  groupName?: string
  totalSpent: number
  pendingDues: number
  status: 'Active' | 'Inactive'
  joinedDate: string
}

export interface DemoEquipment {
  id: string
  code: string
  name: string
  category: 'Tractor' | 'Harvester' | 'Rotavator' | 'Seed Drill' | 'Small Tools'
  brand: string
  registrationNo: string
  rateAmount: number
  rateUnit: 'hour' | 'acre' | 'day'
  status: 'Available' | 'Booked' | 'In Maintenance'
  utilizationPct: number
  hoursRun: number
  lastServiceDate: string
  nextServiceDate: string
  securityDeposit?: number
}

export interface DemoBooking {
  id: string
  bookingNo: string
  farmerId: string
  farmerName: string
  village: string
  equipmentId: string
  equipmentName: string
  operatorId?: string
  operatorName?: string
  startDate: string
  duration: number
  unit: 'hour' | 'acre' | 'day'
  amount: number
  status: 'Confirmed' | 'In Progress' | 'Completed' | 'Pending' | 'Cancelled'
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid'
  fieldLocation: string
  notes?: string
}

export interface DemoOperator {
  id: string
  code: string
  name: string
  phone: string
  specialization: string
  experienceYears: number
  status: 'Available' | 'On Job' | 'Off Duty'
  completedJobs: number
  payoutPerHour: number
  village: string
}

export interface DemoJob {
  id: string
  jobNo: string
  bookingNo: string
  farmerName: string
  village: string
  equipmentName: string
  operatorName: string
  scheduledDate: string
  areaCovered: string
  hoursLogged: number
  status: 'Pending' | 'In Progress' | 'Completed'
  notes?: string
}

export interface DemoInvoice {
  id: string
  invoiceNo: string
  bookingNo: string
  farmerName: string
  village: string
  issuedDate: string
  dueDate: string
  serviceSummary: string
  subtotal: number
  discount: number
  gst: number
  total: number
  paidAmount: number
  status: 'Paid' | 'Partial' | 'Overdue' | 'Unpaid'
}

export interface DemoPayment {
  id: string
  receiptNo: string
  invoiceNo: string
  farmerName: string
  date: string
  amount: number
  method: 'UPI' | 'Cash' | 'Bank Transfer'
  reference: string
}

export interface DemoMaintenance {
  id: string
  ticketNo: string
  equipmentId: string
  equipmentName: string
  type: 'Scheduled Service' | 'Breakdown Repair' | 'Inspection'
  reportedDate: string
  nextServiceDate: string
  cost: number
  technician: string
  status: 'Open' | 'In Progress' | 'Resolved'
  summary: string
}

export interface DemoActivity {
  id: string
  time: string
  title: string
  detail: string
  kind: 'booking' | 'payment' | 'job' | 'maintenance' | 'farmer'
}

export interface DemoSettings {
  businessName: string
  tagline: string
  ownerName: string
  phone: string
  email: string
  address: string
  currency: string
  gstExemptAgri: boolean
  defaultTravelBufferMins: number
  tractorRotavatorRate: number
  harvesterRate: number
  seedDrillRate: number
  smallToolDailyRate: number
  smallToolDeposit: number
  languageSupport: 'English + Hindi' | 'English' | 'Hindi'
}

export const DEMO_MONTHLY_REVENUE = [
  { month: 'Jul', revenue: 118000, bookings: 24, expenses: 32000 },
  { month: 'Aug', revenue: 142000, bookings: 31, expenses: 38500 },
  { month: 'Sep', revenue: 165000, bookings: 36, expenses: 41000 },
  { month: 'Oct', revenue: 214000, bookings: 48, expenses: 52000 },
  { month: 'Nov', revenue: 248000, bookings: 54, expenses: 59000 },
  { month: 'Dec', revenue: 196500, bookings: 42, expenses: 47200 },
]

export const INITIAL_DEMO_FARMERS: DemoFarmer[] = [
  {
    id: 'f-1',
    code: 'FRM-1001',
    name: 'Rajesh Kumar Verma (Sample)',
    phone: '98XXX-11021',
    village: 'Rampur Kalan',
    district: 'Barabanki',
    landAreaAcres: 12.5,
    primaryCrop: 'Wheat & Paddy',
    groupName: 'Rampur Kisan Samuh',
    totalSpent: 28400,
    pendingDues: 4000,
    status: 'Active',
    joinedDate: '2026-08-14',
  },
  {
    id: 'f-2',
    code: 'FRM-1002',
    name: 'Suresh Singh Yadav (Sample)',
    phone: '98XXX-22034',
    village: 'Devipur',
    district: 'Sitapur',
    landAreaAcres: 8.0,
    primaryCrop: 'Sugarcane',
    totalSpent: 19200,
    pendingDues: 0,
    status: 'Active',
    joinedDate: '2026-09-02',
  },
  {
    id: 'f-3',
    code: 'FRM-1003',
    name: 'Meena Devi Patel (Sample)',
    phone: '97XXX-33045',
    village: 'Chandanpur',
    district: 'Barabanki',
    landAreaAcres: 6.2,
    primaryCrop: 'Mustard & Pulses',
    groupName: 'Mahila Krishi Mandal',
    totalSpent: 14500,
    pendingDues: 2700,
    status: 'Active',
    joinedDate: '2026-09-18',
  },
  {
    id: 'f-4',
    code: 'FRM-1004',
    name: 'Harishchandra Mishra (Sample)',
    phone: '99XXX-44056',
    village: 'Kheri Gaon',
    district: 'Hardoi',
    landAreaAcres: 18.0,
    primaryCrop: 'Wheat',
    totalSpent: 46000,
    pendingDues: 10000,
    status: 'Active',
    joinedDate: '2026-07-21',
  },
  {
    id: 'f-5',
    code: 'FRM-1005',
    name: 'Anil Kumar Maurya (Sample)',
    phone: '96XXX-55067',
    village: 'Rampur Kalan',
    district: 'Barabanki',
    landAreaAcres: 5.5,
    primaryCrop: 'Potato & Vegetables',
    groupName: 'Rampur Kisan Samuh',
    totalSpent: 9800,
    pendingDues: 0,
    status: 'Active',
    joinedDate: '2026-10-10',
  },
  {
    id: 'f-6',
    code: 'FRM-1006',
    name: 'Kamlesh Tiwari (Sample)',
    phone: '94XXX-66078',
    village: 'Bhagwanpur',
    district: 'Unnao',
    landAreaAcres: 9.4,
    primaryCrop: 'Paddy & Mustard',
    totalSpent: 15600,
    pendingDues: 1800,
    status: 'Active',
    joinedDate: '2026-10-28',
  },
]

export const INITIAL_DEMO_EQUIPMENT: DemoEquipment[] = [
  {
    id: 'e-1',
    code: 'EQP-01',
    name: 'Mahindra Arjun 555 DI + Rotavator',
    category: 'Tractor',
    brand: 'Mahindra',
    registrationNo: 'UP-41-AB-2101',
    rateAmount: 1000,
    rateUnit: 'hour',
    status: 'Booked',
    utilizationPct: 84,
    hoursRun: 1240,
    lastServiceDate: '2026-11-18',
    nextServiceDate: '2027-01-18',
  },
  {
    id: 'e-2',
    code: 'EQP-02',
    name: 'Claas Crop Tiger Combine Harvester',
    category: 'Harvester',
    brand: 'Claas',
    registrationNo: 'UP-41-CH-4402',
    rateAmount: 2000,
    rateUnit: 'hour',
    status: 'Booked',
    utilizationPct: 78,
    hoursRun: 860,
    lastServiceDate: '2026-11-05',
    nextServiceDate: '2027-01-05',
  },
  {
    id: 'e-3',
    code: 'EQP-03',
    name: 'John Deere 5310 4WD Tractor',
    category: 'Tractor',
    brand: 'John Deere',
    registrationNo: 'UP-41-JD-5310',
    rateAmount: 1000,
    rateUnit: 'hour',
    status: 'Available',
    utilizationPct: 72,
    hoursRun: 980,
    lastServiceDate: '2026-12-01',
    nextServiceDate: '2027-02-01',
  },
  {
    id: 'e-4',
    code: 'EQP-04',
    name: 'Shaktiman Semi Champion Rotavator 7ft',
    category: 'Rotavator',
    brand: 'Shaktiman',
    registrationNo: 'UP-41-RT-7004',
    rateAmount: 900,
    rateUnit: 'acre',
    status: 'Available',
    utilizationPct: 68,
    hoursRun: 640,
    lastServiceDate: '2026-11-26',
    nextServiceDate: '2027-01-26',
  },
  {
    id: 'e-5',
    code: 'EQP-05',
    name: 'Zero-Till Precision Seed Drill (11-Tyne)',
    category: 'Seed Drill',
    brand: 'Fieldking',
    registrationNo: 'UP-41-SD-1105',
    rateAmount: 900,
    rateUnit: 'hour',
    status: 'In Maintenance',
    utilizationPct: 54,
    hoursRun: 420,
    lastServiceDate: '2026-10-12',
    nextServiceDate: '2026-12-28',
  },
  {
    id: 'e-6',
    code: 'EQP-06',
    name: 'Battery Knapsack Sprayer Set (3 Units)',
    category: 'Small Tools',
    brand: 'Aspee',
    registrationNo: 'TOOL-SP-006',
    rateAmount: 300,
    rateUnit: 'day',
    status: 'Available',
    utilizationPct: 61,
    hoursRun: 310,
    lastServiceDate: '2026-12-10',
    nextServiceDate: '2027-03-10',
    securityDeposit: 1000,
  },
  {
    id: 'e-7',
    code: 'EQP-07',
    name: 'Swaraj 855 FE Heavy-Duty Tractor',
    category: 'Tractor',
    brand: 'Swaraj',
    registrationNo: 'UP-41-SW-8557',
    rateAmount: 1000,
    rateUnit: 'hour',
    status: 'Available',
    utilizationPct: 76,
    hoursRun: 1115,
    lastServiceDate: '2026-12-04',
    nextServiceDate: '2027-02-04',
  },
  {
    id: 'e-8',
    code: 'EQP-08',
    name: 'Power Weeder & Brush Cutter Kit',
    category: 'Small Tools',
    brand: 'Honda',
    registrationNo: 'TOOL-PW-008',
    rateAmount: 300,
    rateUnit: 'day',
    status: 'Available',
    utilizationPct: 49,
    hoursRun: 205,
    lastServiceDate: '2026-11-30',
    nextServiceDate: '2027-02-28',
    securityDeposit: 1000,
  },
]

export const INITIAL_DEMO_OPERATORS: DemoOperator[] = [
  {
    id: 'o-1',
    code: 'OPR-101',
    name: 'Ramesh Prasad (Sample)',
    phone: '91XXX-10101',
    specialization: 'Tractor & Rotavator',
    experienceYears: 9,
    status: 'On Job',
    completedJobs: 142,
    payoutPerHour: 120,
    village: 'Rampur Kalan',
  },
  {
    id: 'o-2',
    code: 'OPR-102',
    name: 'Vikram Singh (Sample)',
    phone: '91XXX-20202',
    specialization: 'Combine Harvester',
    experienceYears: 11,
    status: 'On Job',
    completedJobs: 98,
    payoutPerHour: 180,
    village: 'Kheri Gaon',
  },
  {
    id: 'o-3',
    code: 'OPR-103',
    name: 'Dinesh Chauhan (Sample)',
    phone: '91XXX-30303',
    specialization: 'Seed Drill & Ploughing',
    experienceYears: 6,
    status: 'Available',
    completedJobs: 74,
    payoutPerHour: 110,
    village: 'Devipur',
  },
  {
    id: 'o-4',
    code: 'OPR-104',
    name: 'Santosh Kumar (Sample)',
    phone: '91XXX-40404',
    specialization: 'Multi-Equipment',
    experienceYears: 4,
    status: 'Available',
    completedJobs: 51,
    payoutPerHour: 100,
    village: 'Chandanpur',
  },
]

export const INITIAL_DEMO_BOOKINGS: DemoBooking[] = [
  {
    id: 'b-1',
    bookingNo: 'BKG-2026-041',
    farmerId: 'f-1',
    farmerName: 'Rajesh Kumar Verma (Sample)',
    village: 'Rampur Kalan',
    equipmentId: 'e-1',
    equipmentName: 'Mahindra Arjun 555 DI + Rotavator',
    operatorId: 'o-1',
    operatorName: 'Ramesh Prasad (Sample)',
    startDate: '2026-12-26',
    duration: 6,
    unit: 'hour',
    amount: 6000,
    status: 'In Progress',
    paymentStatus: 'Partial',
    fieldLocation: 'North Canal Plot (4.5 Acres)',
  },
  {
    id: 'b-2',
    bookingNo: 'BKG-2026-042',
    farmerId: 'f-4',
    farmerName: 'Harishchandra Mishra (Sample)',
    village: 'Kheri Gaon',
    equipmentId: 'e-2',
    equipmentName: 'Claas Crop Tiger Combine Harvester',
    operatorId: 'o-2',
    operatorName: 'Vikram Singh (Sample)',
    startDate: '2026-12-26',
    duration: 5,
    unit: 'hour',
    amount: 10000,
    status: 'Confirmed',
    paymentStatus: 'Unpaid',
    fieldLocation: 'East Highway Farm (9 Acres)',
  },
  {
    id: 'b-3',
    bookingNo: 'BKG-2026-043',
    farmerId: 'f-2',
    farmerName: 'Suresh Singh Yadav (Sample)',
    village: 'Devipur',
    equipmentId: 'e-3',
    equipmentName: 'John Deere 5310 4WD Tractor',
    operatorId: 'o-3',
    operatorName: 'Dinesh Chauhan (Sample)',
    startDate: '2026-12-24',
    duration: 4,
    unit: 'hour',
    amount: 4000,
    status: 'Completed',
    paymentStatus: 'Paid',
    fieldLocation: 'Village Tube-well Plot (3 Acres)',
  },
  {
    id: 'b-4',
    bookingNo: 'BKG-2026-044',
    farmerId: 'f-3',
    farmerName: 'Meena Devi Patel (Sample)',
    village: 'Chandanpur',
    equipmentId: 'e-4',
    equipmentName: 'Shaktiman Semi Champion Rotavator 7ft',
    operatorId: 'o-4',
    operatorName: 'Santosh Kumar (Sample)',
    startDate: '2026-12-27',
    duration: 3,
    unit: 'acre',
    amount: 2700,
    status: 'Pending',
    paymentStatus: 'Unpaid',
    fieldLocation: 'West Ridge Plot (3 Acres)',
  },
  {
    id: 'b-5',
    bookingNo: 'BKG-2026-045',
    farmerId: 'f-5',
    farmerName: 'Anil Kumar Maurya (Sample)',
    village: 'Rampur Kalan',
    equipmentId: 'e-6',
    equipmentName: 'Battery Knapsack Sprayer Set (3 Units)',
    startDate: '2026-12-22',
    duration: 2,
    unit: 'day',
    amount: 600,
    status: 'Completed',
    paymentStatus: 'Paid',
    fieldLocation: 'South Vegetable Patch',
  },
  {
    id: 'b-6',
    bookingNo: 'BKG-2026-046',
    farmerId: 'f-6',
    farmerName: 'Kamlesh Tiwari (Sample)',
    village: 'Bhagwanpur',
    equipmentId: 'e-7',
    equipmentName: 'Swaraj 855 FE Heavy-Duty Tractor',
    operatorId: 'o-3',
    operatorName: 'Dinesh Chauhan (Sample)',
    startDate: '2026-12-28',
    duration: 4,
    unit: 'hour',
    amount: 4000,
    status: 'Confirmed',
    paymentStatus: 'Partial',
    fieldLocation: 'River Bend Field (3.2 Acres)',
  },
]

export const INITIAL_DEMO_JOBS: DemoJob[] = [
  {
    id: 'j-1',
    jobNo: 'JOB-301',
    bookingNo: 'BKG-2026-041',
    farmerName: 'Rajesh Kumar Verma (Sample)',
    village: 'Rampur Kalan',
    equipmentName: 'Mahindra Arjun 555 DI + Rotavator',
    operatorName: 'Ramesh Prasad (Sample)',
    scheduledDate: '2026-12-26',
    areaCovered: '3.0 / 4.5 acres',
    hoursLogged: 4.0,
    status: 'In Progress',
    notes: 'Second pass rotavation underway.',
  },
  {
    id: 'j-2',
    jobNo: 'JOB-302',
    bookingNo: 'BKG-2026-042',
    farmerName: 'Harishchandra Mishra (Sample)',
    village: 'Kheri Gaon',
    equipmentName: 'Claas Crop Tiger Combine Harvester',
    operatorName: 'Vikram Singh (Sample)',
    scheduledDate: '2026-12-26',
    areaCovered: '0 / 9.0 acres',
    hoursLogged: 0,
    status: 'Pending',
    notes: 'Travel buffer of 45 min added from depot.',
  },
  {
    id: 'j-3',
    jobNo: 'JOB-303',
    bookingNo: 'BKG-2026-043',
    farmerName: 'Suresh Singh Yadav (Sample)',
    village: 'Devipur',
    equipmentName: 'John Deere 5310 4WD Tractor',
    operatorName: 'Dinesh Chauhan (Sample)',
    scheduledDate: '2026-12-24',
    areaCovered: '3.0 / 3.0 acres',
    hoursLogged: 4.0,
    status: 'Completed',
    notes: 'Verified by farmer; invoice settled via UPI.',
  },
  {
    id: 'j-4',
    jobNo: 'JOB-304',
    bookingNo: 'BKG-2026-046',
    farmerName: 'Kamlesh Tiwari (Sample)',
    village: 'Bhagwanpur',
    equipmentName: 'Swaraj 855 FE Heavy-Duty Tractor',
    operatorName: 'Dinesh Chauhan (Sample)',
    scheduledDate: '2026-12-28',
    areaCovered: '0 / 3.2 acres',
    hoursLogged: 0,
    status: 'Pending',
    notes: 'Morning slot 07:30 AM confirmed.',
  },
]

export const INITIAL_DEMO_INVOICES: DemoInvoice[] = [
  {
    id: 'inv-1',
    invoiceNo: 'INV-2026-101',
    bookingNo: 'BKG-2026-041',
    farmerName: 'Rajesh Kumar Verma (Sample)',
    village: 'Rampur Kalan',
    issuedDate: '2026-12-26',
    dueDate: '2027-01-02',
    serviceSummary: 'Tractor + Rotavator (6 hrs @ ₹1,000/hr)',
    subtotal: 6000,
    discount: 0,
    gst: 0,
    total: 6000,
    paidAmount: 2000,
    status: 'Partial',
  },
  {
    id: 'inv-2',
    invoiceNo: 'INV-2026-102',
    bookingNo: 'BKG-2026-042',
    farmerName: 'Harishchandra Mishra (Sample)',
    village: 'Kheri Gaon',
    issuedDate: '2026-12-20',
    dueDate: '2026-12-24',
    serviceSummary: 'Combine Harvester (5 hrs @ ₹2,000/hr)',
    subtotal: 10000,
    discount: 0,
    gst: 0,
    total: 10000,
    paidAmount: 0,
    status: 'Overdue',
  },
  {
    id: 'inv-3',
    invoiceNo: 'INV-2026-103',
    bookingNo: 'BKG-2026-043',
    farmerName: 'Suresh Singh Yadav (Sample)',
    village: 'Devipur',
    issuedDate: '2026-12-24',
    dueDate: '2026-12-31',
    serviceSummary: 'Tractor Operations (4 hrs @ ₹1,000/hr)',
    subtotal: 4000,
    discount: 0,
    gst: 0,
    total: 4000,
    paidAmount: 4000,
    status: 'Paid',
  },
  {
    id: 'inv-4',
    invoiceNo: 'INV-2026-104',
    bookingNo: 'BKG-2026-044',
    farmerName: 'Meena Devi Patel (Sample)',
    village: 'Chandanpur',
    issuedDate: '2026-12-25',
    dueDate: '2027-01-01',
    serviceSummary: 'Rotavator 7ft (3 acres @ ₹900/acre)',
    subtotal: 2700,
    discount: 0,
    gst: 0,
    total: 2700,
    paidAmount: 0,
    status: 'Unpaid',
  },
  {
    id: 'inv-5',
    invoiceNo: 'INV-2026-105',
    bookingNo: 'BKG-2026-045',
    farmerName: 'Anil Kumar Maurya (Sample)',
    village: 'Rampur Kalan',
    issuedDate: '2026-12-22',
    dueDate: '2026-12-29',
    serviceSummary: 'Battery Sprayer Set (2 days @ ₹300/day)',
    subtotal: 600,
    discount: 0,
    gst: 0,
    total: 600,
    paidAmount: 600,
    status: 'Paid',
  },
]

export const INITIAL_DEMO_PAYMENTS: DemoPayment[] = [
  {
    id: 'p-1',
    receiptNo: 'RCP-501',
    invoiceNo: 'INV-2026-103',
    farmerName: 'Suresh Singh Yadav (Sample)',
    date: '2026-12-24',
    amount: 4000,
    method: 'UPI',
    reference: 'UPI/6359128840',
  },
  {
    id: 'p-2',
    receiptNo: 'RCP-502',
    invoiceNo: 'INV-2026-101',
    farmerName: 'Rajesh Kumar Verma (Sample)',
    date: '2026-12-26',
    amount: 2000,
    method: 'Cash',
    reference: 'Advance — Field Gate',
  },
  {
    id: 'p-3',
    receiptNo: 'RCP-503',
    invoiceNo: 'INV-2026-105',
    farmerName: 'Anil Kumar Maurya (Sample)',
    date: '2026-12-22',
    amount: 600,
    method: 'UPI',
    reference: 'UPI/6359004421',
  },
]

export const INITIAL_DEMO_MAINTENANCE: DemoMaintenance[] = [
  {
    id: 'm-1',
    ticketNo: 'MNT-201',
    equipmentId: 'e-5',
    equipmentName: 'Zero-Till Precision Seed Drill (11-Tyne)',
    type: 'Breakdown Repair',
    reportedDate: '2026-12-23',
    nextServiceDate: '2026-12-28',
    cost: 3400,
    technician: 'Suresh Mechanic Workshop',
    status: 'In Progress',
    summary: 'Seed metering chain tensioner replacement and furrow opener alignment.',
  },
  {
    id: 'm-2',
    ticketNo: 'MNT-202',
    equipmentId: 'e-1',
    equipmentName: 'Mahindra Arjun 555 DI + Rotavator',
    type: 'Scheduled Service',
    reportedDate: '2026-11-18',
    nextServiceDate: '2027-01-18',
    cost: 4800,
    technician: 'Authorized Mahindra Center',
    status: 'Resolved',
    summary: 'Engine oil, hydraulic filter, and rotavator blade torque check completed.',
  },
  {
    id: 'm-3',
    ticketNo: 'MNT-203',
    equipmentId: 'e-2',
    equipmentName: 'Claas Crop Tiger Combine Harvester',
    type: 'Inspection',
    reportedDate: '2026-12-19',
    nextServiceDate: '2027-01-05',
    cost: 1200,
    technician: 'In-House Fleet Team',
    status: 'Resolved',
    summary: 'Pre-harvest belt tension, cutter bar blades, and coolant verified.',
  },
]

export const INITIAL_DEMO_ACTIVITIES: DemoActivity[] = [
  {
    id: 'act-1',
    time: '10:42 AM',
    title: 'Partial payment recorded',
    detail: '₹2,000 received via Cash from Rajesh Kumar Verma (Sample) for INV-2026-101.',
    kind: 'payment',
  },
  {
    id: 'act-2',
    time: '09:15 AM',
    title: 'Field job started',
    detail: 'Ramesh Prasad began rotavation at Rampur Kalan (Mahindra Arjun 555 DI).',
    kind: 'job',
  },
  {
    id: 'act-3',
    time: 'Yesterday',
    title: 'Booking confirmed',
    detail: 'Claas Combine Harvester booked by Harishchandra Mishra (Sample) for 5 hrs.',
    kind: 'booking',
  },
  {
    id: 'act-4',
    time: '23 Dec',
    title: 'Maintenance ticket opened',
    detail: 'Zero-Till Seed Drill flagged for chain tensioner repair (MNT-201).',
    kind: 'maintenance',
  },
]

export const INITIAL_DEMO_SETTINGS: DemoSettings = {
  businessName: 'Dharti Agri Rentals',
  tagline: 'Reliable Agricultural Machinery Rental & Fleet Management',
  ownerName: 'Operations Administrator (Demo)',
  phone: '+91-XXXXX-XXXXX (Configurable)',
  email: 'ops@dhartiagri-demo.example',
  address: 'Main Mandi Road, Barabanki, Uttar Pradesh (Sample)',
  currency: 'INR (₹)',
  gstExemptAgri: true,
  defaultTravelBufferMins: 45,
  tractorRotavatorRate: 1000,
  harvesterRate: 2000,
  seedDrillRate: 900,
  smallToolDailyRate: 300,
  smallToolDeposit: 1000,
  languageSupport: 'English + Hindi',
}
