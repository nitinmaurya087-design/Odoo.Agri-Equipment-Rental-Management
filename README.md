# KrishiFleet OS — Agri Equipment Rental Management System

Production Agricultural Machinery & Equipment Rental Management System (**Dharti Agri Rentals**) built with **Next.js 16 (App Router, TypeScript)**, **React 19**, **Tailwind CSS**, **PostgreSQL (Neon in production / Docker locally)**, **Better Auth**, **MapLibre GL**, **Three.js / React Three Fiber**, **Framer Motion**, and **Recharts**.

**Live Production:** https://krishifleet-os.vercel.app  
**Local Demo Guide:** [LOCAL_DEMO_GUIDE.md](./LOCAL_DEMO_GUIDE.md)

## All 17 Business Modules (+ Fleet GPS Map & Settings)
1. **Dashboard (`/dashboard`)** — Corbel Sage/Cream/Obsidian Bento UI backed by real PostgreSQL KPIs, Fleet Performance Gauge, Revenue Lens Chart, Field Demand Heatmap, Equipment Status Donut, and live odometer.
2. **Farmers (`/farmers`)** — Farmer registration, search, updates, and archival.
3. **Villages & Fields (`/villages`)** — Village management and field area tracking (`acres`, `hectares`, `bigha`, `guntha`).
4. **Bookings (`/bookings`)** — Server-validated bookings (`/api/bookings`) with overlap conflict detection (`HTTP 409`).
5. **Scheduling & Allocation (`/scheduling`)** — Equipment & operator assignment (`/api/allocations`).
6. **Equipment (`/equipment`)** — Fleet inventory, hourly/daily/per-acre ₹ rates, and status tracking.
7. **Operators (`/operators`)** — Operator profiles, experience, and tracking consent.
8. **Jobs & Field Operations (`/jobs`)** — Transactional field job lifecycle (`scheduled`/`assigned` → `in_progress` → `paused` → `completed` with `eligible_for_invoice` and `completed_at`).
9. **Small Tools Rental (`/tools`)** — Inventory & quantity-based small tools catalog.
10. **Maintenance & Breakdown (`/maintenance`)** — Service history, breakdown reports, and repair status workflow.
11. **Fuel / Diesel (`/fuel`)** — Diesel entries, litres, cost, supplier, and equipment linking.
12. **Billing & Invoices (`/invoices`)** — English & Hindi (`हिन्दी`) invoices, Print/Save-as-PDF (`Noto Sans Devanagari`), Download HTML, and **Interactive Tear-Off `ReceiptPrinter`** with `Paid`, `Balance`, `Status`, `Additional Charges`, and `Discount`.
13. **Payments & Farmer Dues (`/payments`)** — Cash/UPI/Bank/Cheque partial payments, duplicate reference rejection (`HTTP 409`), overpayment guard (`HTTP 400`), and farmer ledger.
14. **Operator Payouts (`/payouts`)** — Hourly / per-job payouts calculated strictly from completed unpaid jobs.
15. **Subsidy Tracking (`/subsidy`)** — Machinery subsidy claim stages and percentage estimates.
16. **Reports & Analytics (`/reports`)** — Live PostgreSQL revenue, cash collected, outstanding dues, fuel, maintenance, payouts, and net contribution.
17. **Notifications & Alerts (`/notifications`)** — Alert centre, mark-read actions, and EN/HI templates.
- **Fleet GPS Map (`/dashboard/map`)** — 2D/3D MapLibre GL map, 4 basemap layers, category filters, browser GPS (`getCurrentPosition` + `watchPosition` + `clearWatch`), optional operator DB sync (`/api/map/location`), and protected history (`/api/map/history`).
- **Settings (`/settings`)** — Business profile, tax rate, and default rental rates.
- **Public Demo Preview (`/demo`)** — Isolated sample-data UI preview (never touches PostgreSQL).

## Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local`):

```env
DATABASE_URL=postgresql://krishifleet:krishifleet_local@127.0.0.1:5433/krishifleet_local?sslmode=disable
DATABASE_URL_UNPOOLED=postgresql://krishifleet:krishifleet_local@127.0.0.1:5433/krishifleet_local?sslmode=disable
BETTER_AUTH_SECRET=<generate-with: openssl rand -hex 32>
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Optional Integrations** (left blank for offline/local use; safely reported `not_configured` by `/api/health`):
- Cloudflare R2 Storage (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`)
- Outbound SMTP Email (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`)
- Razorpay Online Payments (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)

## Database Migrations (`db/migrations/`)
1. `001_neon_schema.sql` — Core schema + Better Auth tables
2. `002_parity_tables.sql` — Extended parity tables
3. `003_map_gps.sql` — Map coordinates, tracking consent & `operator_location_updates`
4. `004_invoices_field_ops_i18n.sql` — Invoice lifecycle, tax/language fields & job metadata
5. `005_jobs_status_lifecycle.sql` — Expanded `jobs_status_check` (`draft`, `assigned`, `paused`)

*(Production Neon note: apply `005_jobs_status_lifecycle.sql` when convenient; `POST /api/jobs` also includes a safe `23514` fallback for compatibility.)*

## Local Quick Start (Docker PostgreSQL)

```bash
npm install
npm run local:setup   # Starts postgres:16-alpine on 127.0.0.1:5433, applies migrations 001–005, seeds idempotently
npm run local:dev     # Starts Next.js on http://127.0.0.1:3000 (both localhost & 127.0.0.1 trusted locally)
npm run local:check   # Checks GET /api/health
```

## Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Key Reports
- [PRODUCTION_E2E_TEST_REPORT.md](./PRODUCTION_E2E_TEST_REPORT.md)
- [PRODUCTION_READINESS_REPORT.md](./PRODUCTION_READINESS_REPORT.md)
- [QA_MASTER_REPORT.md](./QA_MASTER_REPORT.md)
- [MODULE_TEST_MATRIX.md](./MODULE_TEST_MATRIX.md)
- [BUG_FIX_LOG.md](./BUG_FIX_LOG.md)
- [SECURITY_AUDIT_REPORT.md](./SECURITY_AUDIT_REPORT.md)
- [DEMO_SCRIPT.md](./DEMO_SCRIPT.md)
