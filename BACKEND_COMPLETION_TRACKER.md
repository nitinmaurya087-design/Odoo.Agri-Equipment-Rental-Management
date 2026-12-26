# KrishiFleet OS — Backend Completion Tracker

Last verified against production: **2026-12-26**  
Production URL: https://krishifleet-os.vercel.app  
Repository branch: `main`

Allowed statuses: `NOT STARTED` · `IN PROGRESS` · `CODE COMPLETE` · `CONFIGURATION REQUIRED` · `TEST FAILED` · `VERIFIED` · `BLOCKED`

---

## Core Infrastructure & External Integrations

| Task | Status | Current Evidence | Acceptance Test | Remaining Action |
|---|---|---|---|---|
| **Neon PostgreSQL Connection** | `CONFIGURATION REQUIRED` | Vercel `/api/health` connects to Neon (`configured: true`, `connected: true`), **but** targets blank Marketplace DB `neon-rose-school` (`us-east-1`, 0 public tables) instead of migrated 40-table `krishifleet-os` (`lively-union-91859306`, Singapore). | `GET /api/health` returns `database.connected: true` AND `database.schemaReady: true` with `missingAuthTables: []`. | Update `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct) in Vercel Production env vars from `lively-union-91859306` (`production` / `neondb`), then redeploy. |
| **Database Migrations (001, 002, 003 & 004)** | `VERIFIED` *(on `lively-union-91859306`)* | **41 tables** verified in `public` schema on `krishifleet-os` (`lively-union-91859306`, `production`, `neondb`, compute `ep-ancient-bird-bsnod08x`), including `"user"`, `"session"`, `"account"`, `"verification"`, and `operator_location_updates`. Backup branch `backup-pre-003-004` (`br-patient-morning-bs2hfjhq`) created before applying `003_map_gps.sql` and `004_invoices_field_ops_i18n.sql`. | Re-confirm `schemaReady: true` on `/api/health` once Vercel points to `lively-union-91859306`. | Point Vercel env vars to `lively-union-91859306`. |
| **Better Auth Configuration** | `CONFIGURATION REQUIRED` | `src/lib/auth.ts` & `src/app/api/auth/[...all]/route.ts` return clean `503` when unconfigured; no env var names leaked in public errors. `BETTER_AUTH_SECRET` is absent in Vercel Production. | `GET /api/health` returns `auth.configured: true` and `GET /api/auth/get-session` returns `200` (`null` or session JSON). | Generate secret via `openssl rand -hex 32 \| pbcopy` and add `BETTER_AUTH_SECRET` in Vercel Production, then redeploy. |
| **Signup / Signin / Session / Logout** | `BLOCKED` | `POST /api/auth/sign-up/email` returned `503` (previously `500 SCHEMA_MISMATCH` on `neon-rose-school`). | Register isolated test account → confirm in Neon → sign in → refresh → open `/dashboard` → logout → confirm invalidated. | Unblock after Neon DB switch + `BETTER_AUTH_SECRET` + redeploy. |
| **Forgot / Reset Password UI** | `CODE COMPLETE` | `/forgot-password` and `/reset-password` implemented with Better Auth `resetPassword`; fails honestly when token missing or SMTP unconfigured. | Request reset email → click token link → set new password → sign in. | Configure SMTP credentials. |
| **Protected Routes & Fail-Closed APIs** | `VERIFIED` | `/dashboard` redirects unauthenticated requests (`307 → /login?next=%2Fdashboard`). All unauthenticated protected API routes return `503` (zero data leak). | Unauthenticated access never returns private records; authenticated RBAC enforces `401`/`403`. | Run authenticated cross-user RBAC test once auth is unblocked. |
| **RBAC (`admin`, `staff`, `farmer`, `operator`)** | `CODE COMPLETE` | `requireAuth()` & `requireRole()` implemented in `src/lib/api/auth.ts`; admin-only check on `GET /api/inquiries`. | Test unauthorized cross-user requests return `403`. | Run live multi-role E2E after auth is unblocked. |
| **Cloudflare R2 Storage** | `CONFIGURATION REQUIRED` | `src/lib/storage.ts` & `/api/storage/sign` implemented with path sanitization (`..` stripped) and clean `503` when missing credentials. | Upload real test file → verify object exists in `krishifleet-os-storage` → download & compare contents. | Add `R2_ACCESS_KEY_ID` & `R2_SECRET_ACCESS_KEY` in Vercel Production (bucket `krishifleet-os-storage` already set). |
| **SMTP Transactional Email** | `CONFIGURATION REQUIRED` | `src/lib/email.ts` checks `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` and never reports fake send success. | Deliver real test email to designated recipient & verify receipt. | Add SMTP credentials + attach transport library (`nodemailer`) when credentials are supplied. |
| **Razorpay Online Payments** | `CONFIGURATION REQUIRED` | `src/lib/razorpay.ts`, `/api/payments/razorpay/order`, and `/api/payments/razorpay/webhook` implemented with server-side balance lookup, timing-safe HMAC-SHA256 verification, and idempotent webhook processing. Manual recording stays separate. | Complete Razorpay test-mode payment → verify signature/webhook → confirm invoice updates exactly once. | Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (test mode first). |
| **Health & Readiness Reporting** | `VERIFIED` | `GET /api/health` accurately separates `liveness`, `database`, `schemaReady`, `auth`, `storage`, `email`, and `onlinePayments`, returning HTTP `503` when not ready. | Returns HTTP `200` `healthy` only when DB, schema, and auth are all ready. | Re-verify `200` after Vercel env vars are updated. |
| **Interactive Demo Mode (`/demo`)** | `VERIFIED` | Corbel-styled green/sage demo dashboard + 8 interactive modules verified live with `0` console errors, `0` write requests, and clean desktop header (`1440px`/`1280px`/`1024px`). | Live navigation, conflict checks, payment sync, and Reset Demo Data all pass. | None required for demo; isolated from production DB. |

---

## 17 Business Modules Status Matrix

| # | Module | Route / API | Status | Notes |
|---|---|---|---|---|
| 1 | Dashboard | `/dashboard` · `/api/dashboard/overview`, `/api/dashboard/stats` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 2 | Farmers & Groups | `/farmers` · `/api/farmers`, `/api/farmer-groups` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 3 | Villages & Fields | `/villages` · `/api/villages`, `/api/fields` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 4 | Bookings | `/bookings` · `/api/bookings` | `CODE COMPLETE` | Transactional `FOR UPDATE` overlap & maintenance guard implemented |
| 5 | Scheduling & Allocation | `/scheduling` · `/api/allocations` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 6 | Equipment | `/equipment` · `/api/equipment` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 7 | Operators | `/operators` · `/api/operators` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 8 | Jobs & Field Work | `/jobs` · `/api/jobs` | `CODE COMPLETE` | Transactional `FOR UPDATE` + strict lifecycle state machine implemented; live `HTTP 503` (auth/DB config) |
| 18 | Map & GPS Fleet Tracking | `/dashboard/map`, `/demo/map` · `/api/map/locations`, `/api/map/location`, `/api/map/history` | `CODE COMPLETE` | `/demo/map` verified `PASS` (24 pins, Hindi, 0 errors); live `/api/map/*` `HTTP 503` (auth/DB config) |
| 9 | Small Tools Rental | `/tools` · `/api/tools` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 10 | Maintenance & Breakdown | `/maintenance` · `/api/maintenance` | `CODE COMPLETE` | Transactional duplicate guard + resolve `PATCH` implemented |
| 11 | Fuel / Diesel | `/fuel` · `/api/fuel` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 12 | Billing & Invoices | `/invoices` · `/api/invoices` | `CODE COMPLETE` | Transactional GST-free ledger implemented |
| 13 | Payments & Farmer Dues | `/payments` · `/api/payments` | `CODE COMPLETE` | Clean `404`/`400`/`409`, duplicate ref guard, booking sync, honest gateway state |
| 14 | Operator Payouts | `/payouts` · `/api/payouts` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 15 | Subsidy Tracking | `/subsidy` · `/api/subsidies` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 16 | Reports & Analytics | `/reports` · `/api/reports` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| 17 | Notifications & Alerts | `/notifications` · `/api/notifications` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| — | Inquiries (Public → Admin) | `/api/inquiries` | `CODE COMPLETE` | Phone regex, 10-min duplicate guard, admin `GET`, `PATCH` |
| — | Tractor EMIs | `/api/emis` | `CODE COMPLETE` | Live DB test `BLOCKED` by Vercel env vars |
| — | Settings & Storage | `/settings` · `/api/settings`, `/api/storage/sign` | `CODE COMPLETE` | R2 returns clean `503` when unconfigured |
