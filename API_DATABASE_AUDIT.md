# API & Database Audit (`https://krishifleet-os.vercel.app`)

## Environment Variable Presence (Names Only — Zero Values Read)

| Variable | Status | Required? |
| --- | --- | --- |
| `DATABASE_URL` | **PRESENT** | Yes (runtime pooled) |
| `DATABASE_URL_UNPOOLED` | **MISSING** | Recommended (direct migrations/tooling) |
| `BETTER_AUTH_SECRET` | **PRESENT** | Yes |
| `BETTER_AUTH_URL` | **PRESENT** | Yes |
| `NEXT_PUBLIC_APP_URL` | **PRESENT** | Yes |
| `R2_ACCOUNT_ID`, `R2_BUCKET_NAME` | **PRESENT** | Optional |
| `R2_ACCESS_KEY_ID`, `SMTP_HOST`, `RAZORPAY_KEY_ID` | **MISSING** | Optional |

## Production Health (`GET /api/health`)
- **Round 1:** `HTTP 200` (`2388ms` cold Neon compute wake-up)
- **Round 2:** `HTTP 200` (`705ms` warm)
- `database.provider: "neon-postgresql"`, `configured: true`, `connected: true`, `schemaReady: true`
- `auth.provider: "better-auth"`, `configured: true`

## Authenticated Dashboard APIs (Live Browser)
- `GET /api/auth/get-session` → **`HTTP 200`**
- `GET /api/notifications` → **`HTTP 200`**
- `GET /api/dashboard/overview?season=all` → **`HTTP 200`**
- `GET /api/dashboard/stats` → **`HTTP 200`**

## Unauthenticated Guards (R1 & R2)
All `14/14` tested API endpoints returned **`HTTP 401`** in both rounds (`/api/farmers`, `/api/bookings`, `/api/equipment`, `/api/operators`, `/api/jobs`, `/api/invoices`, `/api/payments`, `/api/reports`, `/api/settings`, `/api/notifications`, `/api/map/locations`, `/api/map/history`, `/api/dashboard/overview`, `/api/dashboard/stats`).

## Schema Note
- Migrations `001`–`004` were previously applied on production Neon.
- Additive migration `db/migrations/005_jobs_status_lifecycle.sql` is applied on local `krishifleet_local` and **pending** on production Neon.
