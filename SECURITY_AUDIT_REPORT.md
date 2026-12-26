# Production Security Audit Report (`https://krishifleet-os.vercel.app`)

**Deployment:** `dpl_B6a7rm6ZYqceqC8WGtemvUz5RxtP` (`359841d`)  
**Scope:** Non-destructive read-only production checks + static codebase verification

| Security Area | Status | Evidence |
| --- | --- | --- |
| Unauthenticated API access | **PASS** | `14/14` protected API endpoints returned **`HTTP 401`** in both Round 1 and Round 2 |
| Protected page redirects | **PASS** | `/dashboard` & `/dashboard/map` returned **`HTTP 307`** → `/login?next=...` |
| Invalid credentials handling | **PASS** | `POST /api/auth/sign-in/email` returned **`HTTP 401`** (`"Invalid email or password"`) — no user enumeration, no `503` |
| Session invalidation on logout | **PASS** | `POST /api/auth/sign-out` returned **`HTTP 200`**; follow-up `/dashboard` redirected to `/login?next=%2Fdashboard` |
| Runtime error leakage | **PASS** | Vercel `get_runtime_errors` (last 1h): **`0` application errors**, only `pg` v8 `sslmode=require` deprecation notice |
| Secret exposure | **PASS** | Env checks read **key names only** (`32` unique keys); zero secrets exposed in chat, logs, or frontend |
| Local/prod isolation | **PASS** | Localhost uses Docker `krishifleet_local` (`5433`); Production uses Neon PostgreSQL |
| Optional integrations safety | **PASS** | `cloudflare-r2`, `smtp`, `razorpay` cleanly disabled (`not_configured` / `manual_recording_only`) |

## Recommendations (Non-Blocking)
- Add `DATABASE_URL_UNPOOLED` in Vercel Production for future direct migrations/CLI tasks.
- Switch `sslmode=require` → `sslmode=verify-full` in `DATABASE_URL` to silence the `pg` v8 notice.
- Apply additive migration `db/migrations/005_jobs_status_lifecycle.sql` to production Neon before heavy operator-assigned Field Jobs usage in production.
