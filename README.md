# KrishiFleet OS — Agri Equipment Rental Management System (17 Modules)

Production-ready Agricultural Machinery & Equipment Rental Management System built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + Storage)**, **Three.js / React Three Fiber**, **Framer Motion**, and **Recharts**.

## All 17 Admin Modules
1. **Dashboard (`/dashboard`)** — Real-time KPIs, revenue trends (₹), category distribution, 3D showcase.
2. **Farmers (`/farmers`)** — Farmer registration, search, and soft archival.
3. **Villages & Fields (`/villages`)** — Village management and field area tracking (acres, hectares, bigha, guntha).
4. **Bookings (`/bookings`)** — Server-validated bookings (`/api/bookings`) with overlap conflict prevention and printable receipts.
5. **Scheduling & Allocation (`/scheduling`)** — Equipment & operator assignment with double-booking prevention (`/api/allocations`).
6. **Equipment (`/equipment`)** — Fleet inventory, hourly/daily/per-acre ₹ rates, and category filters.
7. **Operators (`/operators`)** — Operator profiles, skills, and availability.
8. **Jobs & Field Work (`/jobs`)** — Field work logging, operating hours, and completion tracking.
9. **Small Tools Rental (`/tools`)** — Inventory & quantity-based rentals with stock validation.
10. **Maintenance & Breakdown (`/maintenance`)** — Service history, breakdown reporting, and automatic equipment status sync.
11. **Fuel / Diesel Management (`/fuel`)** — Diesel entries, cost/litre, L/hr consumption analytics, and machine running cost charts.
12. **Billing & Invoices (`/invoices`)** — GST-free invoice generation (`/api/invoices`) from completed jobs with duplicate prevention and printable/PDF view.
13. **Payments & Farmer Dues (`/payments`)** — Cash/UPI partial payments (`/api/payments`), auditable farmer ledger, village-wise dues, and Hindi reminders.
14. **Operator Payouts (`/payouts`)** — Configurable hourly/per-job payouts (`/api/payouts`) with duplicate job payout prevention.
15. **Subsidy Tracking (`/subsidy`)** — Combine Harvester & machinery subsidy claims with configurable 40% indicative estimate and stage tracking.
16. **Reports & Business Analytics (`/reports`)** — Cross-module profitability (Income vs Fuel & Maintenance), utilization, Straw Reaper follow-ups, and CSV/Print export.
17. **Notifications & Alerts (`/notifications`)** — Alert centre, category filters, mark-read actions, and editable Hindi & English templates.

## Environment Variables
Copy `.env.example` to `.env.local` and configure:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Database Setup
Run both SQL migrations in order in your Supabase SQL Editor:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_extended_modules.sql`

## Verification & Deployment
```bash
npm install
npx tsc --noEmit
npm run lint
npm run build
```
Push to GitHub and deploy to Vercel with the environment variables above.
