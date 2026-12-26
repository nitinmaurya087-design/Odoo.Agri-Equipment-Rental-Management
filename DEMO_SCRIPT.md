# KrishiFleet OS — 5–7 Minute Hackathon Video Walkthrough Script

**Target Duration:** ~6 minutes  
**Environment:** Localhost (`http://localhost:3000`) backed by Docker PostgreSQL (`krishifleet_local`)  
**Audience:** Hackathon judges

---

## Pre-Recording Checklist (30 seconds before recording)

1. Confirm Docker Postgres is healthy: `docker ps` shows `krishifleet-local-pg` `(healthy)`.
2. Confirm server is running on `http://localhost:3000` (use `localhost`, **not** `127.0.0.1`).
3. Verify health endpoint: `npm run local:check` returns `"status":"healthy","ready":true`.
4. Open browser tabs ready:
   - Tab 1: `http://localhost:3000` (public landing page)
   - Tab 2: `http://localhost:3000/signup` (or `/login` with your demo judge account)
   - Tab 3: `http://localhost:3000/demo/billing` (optional quick preview of bilingual invoice layout)

---

## 0:00 – 0:45 | Opening & Problem Statement

- **Screen:** `http://localhost:3000` (Hero + interactive demo walkthrough player)
- **Narration:**
  > "Hi everyone! This is **KrishiFleet OS**, built for **Dharti Agri Rentals** — an end-to-end Agricultural Equipment Rental Management System. Small and mid-sized agri-rental businesses still track tractor bookings, operator shifts, diesel logs, invoices, and farmer dues on paper notebooks. We digitized the entire workflow from farmer registration to GST-ready bilingual invoicing, live GPS tracking, and real-time profit reporting — running right now on a real PostgreSQL database."

## 0:45 – 1:30 | Real Authentication & Protected Dashboard

- **Screen:** Try opening `http://localhost:3000/dashboard` while logged out → redirects cleanly to `/login?next=%2Fdashboard`.
- Show invalid login returning `"Invalid email or password"`.
- Sign up or sign in via `/signup` or `/login` (`Better Auth` + PostgreSQL sessions).
- Refresh `/dashboard` to prove the session persists.
- **Narration:**
  > "Every admin route and API is protected by Better Auth with PostgreSQL-backed sessions. Logged-out users are redirected to login, invalid credentials are rejected cleanly, and refreshing the page preserves our authenticated session."

## 1:30 – 2:30 | Core Fleet & Customer Setup (Farmers, Equipment, Operators, Villages)

- **Screen:** Quickly click through `/farmers`, `/villages`, `/equipment`, and `/operators`.
- Show the seeded Lucknow–Barabanki belt records (villages, farmers with GPS, tractors/harvesters, operators with tracking consent).
- Create a quick test farmer (or edit an existing farmer's name) and refresh the page to prove PostgreSQL persistence.
- **Narration:**
  > "Here we manage all 17 operational modules. Everything loads directly from PostgreSQL — villages, fields, farmers, equipment rates, and operators. Let's update a farmer record and refresh — the change persists immediately in the database."

## 2:30 – 3:45 | Complete Business Workflow (Booking → Allocation → Field Job → Completion)

- **Screen:** Open `/bookings` → create a booking and briefly mention conflict protection (overlapping bookings for the same equipment return `HTTP 409`).
- Open `/scheduling` → allocate equipment and operator to the booking.
- Open `/jobs` → show the field job lifecycle (`scheduled` / `assigned` → `in_progress` → `completed`, which automatically timestamps `completed_at` and marks `eligible_for_invoice = true`).
- **Narration:**
  > "When a farmer books a tractor, KrishiFleet OS automatically checks for scheduling conflicts and prevents double-booking. After allocating an operator, the field job progresses through a transactional state machine right inside PostgreSQL — recording operating hours, area covered, completion timestamps, and invoice eligibility."

## 3:45 – 4:45 | Bilingual Invoices (English / Hindi), Payments & Reports

- **Screen:** Open `/invoices` → show an English and Hindi (`हिन्दी`) invoice with accurate subtotal, discount, GST/tax, and balance totals.
- Click Print / Save as PDF to show Devanagari typography (`Noto Sans Devanagari`) rendering cleanly.
- Open `/payments` → record a payment (and mention duplicate UPI/reference detection returns `HTTP 409`).
- Open `/reports` → show real database aggregations: gross revenue, collected cash, outstanding dues, fuel expense, maintenance expense, operator payouts, and net operating contribution.
- **Narration:**
  > "Invoices can be generated in both English and Hindi with proper Devanagari typography for print and PDF export. Recording a payment updates farmer dues atomically and blocks duplicate payment references. Our Reports module computes live financial totals directly from PostgreSQL — revenue, dues, diesel costs, maintenance, and net operating contribution."

## 4:45 – 5:35 | 2D / 3D GPS Fleet Map & Language Switching

- **Screen:** Open `/dashboard/map`.
- Show the **14 mapped markers** (`Equipment`, `Operators`, `Farmers`, `Bookings`, `Field Jobs`).
- Toggle **Category filters** (e.g., toggle `Equipment` off/on and watch the counter update live).
- Switch between **2D Map** and **3D Terrain** and show the layer selector (`Street`, `Satellite`, `Hybrid`, `Terrain`).
- Click the **EN / हिंदी** toggle in the header and show the translated title & controls.
- **Narration:**
  > "Our MapLibre-powered Fleet Map supports 2D and 3D terrain modes, four basemap layers, category filtering, and operator consent privacy checks — coordinates are only shown when tracking consent is enabled. Note that live hardware GPS requires a physical mobile device, so on desktop we display seeded GPS coordinates from PostgreSQL."

## 5:35 – 6:15 | Closing & Architecture Recap

- **Screen:** Switch back to `/dashboard` (clean overview) or `/maintenance`, `/fuel`, `/payouts`, `/subsidy`, `/tools`, `/notifications`, `/settings`.
- **Narration:**
  > "Beyond the core workflow, KrishiFleet OS includes small tools rental, maintenance & breakdown tracking, diesel logs, operator payouts, subsidy applications, notifications, and business settings — all running on Next.js 16, React 19, TypeScript, Tailwind CSS, Better Auth, MapLibre GL, and PostgreSQL. Everything is reproducible with a single `npm run local:setup` command. Thank you!"
