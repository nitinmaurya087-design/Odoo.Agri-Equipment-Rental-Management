# KrishiFleet OS — Third-Party Integrations Tracker

Last verified: `2026-12-26`

| Service | Purpose | Required Env Vars | Free Tier? | Setup Status | Live Test Status | Fallback / Notes |
|---|---|---|---|---|---|---|
| **GitHub** | Source control (`origin` & `github-target`) | None (local git auth) | Yes | `CONFIGURED` | `PASS` (both remotes synced) | None required |
| **Vercel** | Production Next.js hosting (`krishifleet-os.vercel.app`) | `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | Yes (Hobby) | `CONFIGURED` | `PASS` (`READY` deployment, 71/71 routes) | Primary host |
| **Neon PostgreSQL** | Primary relational database (`lively-union-91859306`, `production`, `neondb`, 41 tables) | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Yes (Free tier) | `BLOCKED` (Vercel bound to wrong `neon-rose-school` store) | `PASS` (schema/backup/migrations `001`–`004` verified in Neon Console) | Disconnect `store_0sUnIxQAVxfxVF8V` in Vercel and set real pooled/direct URLs |
| **Better Auth** | Auth, sessions, RBAC | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Yes (OSS) | `BLOCKED` (`BETTER_AUTH_SECRET` missing in Vercel) | `BLOCKED` (HTTP `503` fail-closed) | Fresh 44-char secret generated to clipboard |
| **Docker** | Reproducible local build & container verification | None (uses `.env.local` at runtime) | Yes | `CONFIGURED` (`Dockerfile`, `.dockerignore`, `docker-compose.yml`) | **`PASS`** (`build 68.0s`, `/demo/map 200`, `/dashboard/map 307`, `/api/health 503 liveness:ok`, non-root `nextjs`, clean stop) | Local only — never substitutes Neon Production |
| **Render** | Background worker / persistent API hosting | N/A | Free tier (sleeps on idle) | `NOT NEEDED` | `SKIPPED` | Option A selected: zero queues/workers/cron exist in repo |
| **Cloudflare R2** | Object storage for photos/docs/attachments | `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Yes (10 GB free) | `PARTIAL` (account ID & bucket set; keys missing) | `NOT CONFIGURED` | `/api/storage/sign` returns clean `503` |
| **SMTP Email** | Verification, password reset & alert emails | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Depends on provider | `NOT CONFIGURED` | `NOT CONFIGURED` | Never reports fake send success |
| **Razorpay** | Online INR payment gateway (optional) | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Pay-per-tx (Test mode free) | `NOT CONFIGURED` | `NOT CONFIGURED` | Manual Cash/UPI recording stays independent |
| **Map Tiles & DEM** | MapLibre 2D/3D tiles (OSM, Esri, OpenTopo, AWS Terrarium) | None (zero-API-key) | Yes (with attribution) | `CONFIGURED` | `PASS` (verified live on `/demo/map` with 24 pins) | Straight-line Haversine distance (no fake road ETA) |
