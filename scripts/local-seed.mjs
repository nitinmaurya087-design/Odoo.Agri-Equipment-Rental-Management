import fs from 'node:fs'
import path from 'node:path'
import { Client } from 'pg'

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    const key = trimmed.slice(0, idx).trim()
    const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '')
    if (!process.env[key]) process.env[key] = val
  }
}

loadEnvLocal()

const dbUrl = process.env.DATABASE_URL
if (!dbUrl) {
  console.error('DATABASE_URL is not set.')
  process.exit(1)
}
const parsed = new URL(dbUrl)
if (!['localhost', '127.0.0.1'].includes(parsed.hostname)) {
  console.error(`Refusing to seed non-local host: ${parsed.hostname}`)
  process.exit(1)
}

const client = new Client({ connectionString: dbUrl })
await client.connect()

try {
  await client.query('BEGIN')

  // 1. Villages
  const villages = [
    ['Barabanki', 'Nawabganj', 'Barabanki', 'Uttar Pradesh', '225001'],
    ['Malihabad', 'Malihabad', 'Lucknow', 'Uttar Pradesh', '226102'],
    ['Bakshi Ka Talab', 'BKT', 'Lucknow', 'Uttar Pradesh', '226201'],
    ['Mohanlalganj', 'Mohanlalganj', 'Lucknow', 'Uttar Pradesh', '226301'],
  ]
  const villageIds = []
  for (const [name, taluka, district, state, pincode] of villages) {
    const res = await client.query(
      `INSERT INTO villages (name, taluka, district, state, pincode)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (name, district, state) DO UPDATE SET taluka = EXCLUDED.taluka
       RETURNING id`,
      [name, taluka, district, state, pincode]
    )
    villageIds.push(res.rows[0].id)
  }

  // 2. Farmers (with realistic local GPS coords)
  const farmers = [
    ['FRM-101', 'Ramesh Kumar Verma', '9876500101', villageIds[0], 'Barabanki', 'Uttar Pradesh', 26.9268, 81.1912],
    ['FRM-102', 'Harishchandra Mishra', '9876500102', villageIds[1], 'Lucknow', 'Uttar Pradesh', 26.9195, 80.7087],
    ['FRM-103', 'Sunita Devi Yadav', '9876500103', villageIds[2], 'Lucknow', 'Uttar Pradesh', 27.0014, 80.9318],
    ['FRM-104', 'Mahesh Prasad Patel', '9876500104', villageIds[3], 'Lucknow', 'Uttar Pradesh', 26.6789, 80.9866],
  ]
  const farmerIds = []
  for (const [code, name, mobile, vid, district, state, lat, lng] of farmers) {
    const res = await client.query(
      `INSERT INTO farmers (farmer_code, full_name, mobile, village_id, district, state, latitude, longitude)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (farmer_code) DO UPDATE SET full_name = EXCLUDED.full_name, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude
       RETURNING id`,
      [code, name, mobile, vid, district, state, lat, lng]
    )
    farmerIds.push(res.rows[0].id)
  }

  // 3. Equipment
  const equipment = [
    ['EQP-01', 'Mahindra Arjun 555 DI', 'tractor', 'Mahindra', '555 DI', 'UP-41-AB-2101', 750, 4500, 1100, 'rented', 'Barabanki Yard', 26.9295, 81.185],
    ['EQP-02', 'John Deere 5310 4WD', 'tractor', 'John Deere', '5310', 'UP-41-JD-5310', 850, 5200, 1250, 'available', 'Malihabad Hub', 26.922, 80.715],
    ['EQP-03', 'Claas Crop Tiger Harvester', 'harvester', 'Claas', 'Crop Tiger 30', 'UP-41-CH-4402', 2000, 12000, 2400, 'available', 'BKT Station', 26.998, 80.928],
    ['EQP-04', 'Shaktiman 7ft Rotavator', 'rotavator', 'Shaktiman', 'Semi Champion', 'UP-41-RT-7004', 500, 3000, 900, 'maintenance', 'Workshop Bay 1', 26.682, 80.99],
  ]
  const eqIds = []
  for (const [code, name, cat, brand, model, reg, hr, day, acre, status, loc, lat, lng] of equipment) {
    const res = await client.query(
      `INSERT INTO equipment (equipment_code, name, category, brand, model, registration_number, hourly_rate, daily_rate, per_acre_rate, status, location, latitude, longitude, location_updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW())
       ON CONFLICT (equipment_code) DO UPDATE SET status = EXCLUDED.status, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude
       RETURNING id`,
      [code, name, cat, brand, model, reg, hr, day, acre, status, loc, lat, lng]
    )
    eqIds.push(res.rows[0].id)
  }

  // 4. Operators (with explicit demo tracking_consent = TRUE)
  const operators = [
    ['OPR-01', 'Dinesh Yadav', '9876500201', 8, 'assigned', eqIds[0], 26.9285, 81.187],
    ['OPR-02', 'Rajesh Kumar', '9876500202', 5, 'available', eqIds[1], 26.9205, 80.711],
    ['OPR-03', 'Vikram Singh', '9876500203', 10, 'available', eqIds[2], 27.003, 80.935],
  ]
  const opIds = []
  for (const [code, name, mobile, exp, status, eqId, lat, lng] of operators) {
    const res = await client.query(
      `INSERT INTO operators (operator_code, full_name, mobile, experience_years, status, assigned_equipment_id, latitude, longitude, tracking_consent, tracking_status, location_updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,TRUE,'live',NOW())
       ON CONFLICT (operator_code) DO UPDATE SET status = EXCLUDED.status, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, tracking_consent = TRUE, tracking_status = 'live', location_updated_at = NOW()
       RETURNING id`,
      [code, name, mobile, exp, status, eqId, lat, lng]
    )
    opIds.push(res.rows[0].id)
  }

  // 5. Fields
  const fieldCheck = await client.query('SELECT COUNT(*)::int AS c FROM fields')
  if (fieldCheck.rows[0].c === 0) {
    await client.query(
      `INSERT INTO fields (farmer_id, village_id, field_name, survey_number, area, area_unit, crop_type, latitude, longitude)
       VALUES
         ($1,$5,'North Wheat Plot','KH-104',4.5,'acres','Wheat',26.931,81.193),
         ($2,$6,'East Paddy Field','KH-218',6.0,'acres','Paddy',26.917,80.706),
         ($3,$7,'South Sugarcane Farm','KH-309',3.2,'acres','Sugarcane',27.004,80.930),
         ($4,$8,'West Mustard Plot','KH-412',5.0,'acres','Mustard',26.676,80.985)`,
      [farmerIds[0], farmerIds[1], farmerIds[2], farmerIds[3], villageIds[0], villageIds[1], villageIds[2], villageIds[3]]
    )
  }

  // 6. Bookings (idempotent by booking_code)
  const bkg1 = await client.query(
    `INSERT INTO bookings (booking_code, farmer_id, equipment_id, start_datetime, end_datetime, duration_hours, area_to_cover, rental_charge, total_amount, advance_paid, balance_amount, status, payment_status, notes)
     VALUES ('BKG-LOCAL-001', $1, $2, NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '5 hours', 5, 4.5, 3750, 3750, 2000, 1750, 'completed', 'partial', 'Local demo completed ploughing booking')
     ON CONFLICT (booking_code) DO UPDATE SET status = EXCLUDED.status
     RETURNING id`,
    [farmerIds[0], eqIds[0]]
  )
  await client.query(
    `INSERT INTO bookings (booking_code, farmer_id, equipment_id, start_datetime, end_datetime, duration_hours, area_to_cover, rental_charge, total_amount, advance_paid, balance_amount, status, payment_status, notes)
     VALUES ('BKG-LOCAL-002', $1, $2, NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day' + INTERVAL '4 hours', 4, 6.0, 3400, 3400, 0, 3400, 'approved', 'unpaid', 'Upcoming rotavation demo booking')
     ON CONFLICT (booking_code) DO UPDATE SET status = EXCLUDED.status`,
    [farmerIds[1], eqIds[1]]
  )

  // 7. Jobs / Field Operations
  await client.query(
    `INSERT INTO jobs (job_code, booking_id, farmer_id, equipment_id, operator_id, job_date, work_type, area_covered, operating_hours, charges, status, priority, latitude, longitude, eligible_for_invoice)
     VALUES ('JOB-LOCAL-001', $1, $2, $3, $4, CURRENT_DATE - 2, 'Deep Ploughing', 4.5, 5, 3750, 'completed', 'high', 26.931, 81.193, TRUE)
     ON CONFLICT (job_code) DO NOTHING`,
    [bkg1.rows[0].id, farmerIds[0], eqIds[0], opIds[0]]
  )

  // 8. Invoice
  await client.query(
    `INSERT INTO invoices (invoice_number, booking_id, farmer_id, equipment_id, billing_mode, quantity, unit_label, unit_rate, subtotal, total_amount, paid_amount, balance_amount, status, invoice_state, invoice_language, notes)
     VALUES ('INV-LOCAL-001', $1, $2, $3, 'hourly', 5, 'hrs', 750, 3750, 3750, 2000, 1750, 'partial', 'finalized', 'en', 'Local demo GST-free agricultural invoice')
     ON CONFLICT (invoice_number) DO NOTHING`,
    [bkg1.rows[0].id, farmerIds[0], eqIds[0]]
  )

  // 9. Public Inquiries (sample)
  const inqCheck = await client.query('SELECT COUNT(*)::int AS c FROM public_inquiries')
  if (inqCheck.rows[0].c === 0) {
    await client.query(
      `INSERT INTO public_inquiries (full_name, mobile, village, equipment_interest, message)
       VALUES ('Anil Sharma (Demo)', '9876500999', 'Barabanki', 'Tractor', 'Need 4WD tractor for wheat sowing next week')`
    )
  }

  await client.query('COMMIT')
  console.log('SEED COMPLETE: local demo data inserted idempotently into krishifleet_local')
} catch (err) {
  await client.query('ROLLBACK')
  throw err
} finally {
  await client.end()
}
