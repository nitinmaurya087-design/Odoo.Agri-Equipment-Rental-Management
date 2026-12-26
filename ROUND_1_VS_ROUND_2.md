# Round 1 vs Round 2 Comparison (`https://krishifleet-os.vercel.app`)

| Test Group | Round 1 | Round 2 | Latency (R1 → R2) | Variance / Notes |
| --- | --- | --- | --- | --- |
| Public routes (`/` `/login` `/signup` `/forgot-password` `/contact` `/about` `/machinery`) | **7/7 HTTP 200** | **7/7 HTTP 200** | `288–687ms` → `59–200ms` | Warm edge cache significantly faster in R2 |
| Health API (`GET /api/health`) | **HTTP 200** (`ready: true`) | **HTTP 200** (`ready: true`) | `2388ms` → `705ms` | Cold Neon compute wake-up in R1, warm in R2 |
| Protected route redirects (`/dashboard`, `/dashboard/map`) | **2/2 HTTP 307** | **2/2 HTTP 307** | `67–70ms` → `55–66ms` | Identical redirect targets (`/login?next=...`) |
| Demo preview routes (`/demo`, `/demo/billing`, `/demo/map`) | **3/3 HTTP 200** | **3/3 HTTP 200** | `71–744ms` → `64–122ms` | Stable |
| Protected API guards (14 endpoints unauthenticated) | **14/14 HTTP 401** | **14/14 HTTP 401** | `269–339ms` → `265–373ms` | Identical across both rounds |
| Browser Sign-In / Sign-Out cycle (`prod-audit-qa-20261226@example.com`) | **PASS (`200 → 200`)** | **PASS (`200 → 200`)** | — | Both rounds redirected cleanly |
| **Total Repeated Critical Cases** | **27/27 (100%)** | **27/27 (100%)** | — | **0 intermittent failures** |
