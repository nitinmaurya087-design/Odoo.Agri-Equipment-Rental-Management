# KrishiFleet OS — Security Audit (Local Application)

**Target:** `http://localhost:3000` (Production Neon / Vercel NOT modified or penetration-tested)  
**Date:** 2026-12-26

| Security Check | Method | Result | Evidence |
| --- | --- | --- | --- |
| Route authentication coverage | Static scan of `src/app/api/*/route.ts` | **PASS** | Every route except `/api/health` calls `requireAuth()` or `requireRole()` |
| Unauthenticated API access | Dynamic (`GET /api/bookings`, `GET /api/farmers`, `GET /api/map/locations`) | **PASS** | All returned **`HTTP 401`** |
| Session invalidation on logout | Dynamic (`POST /api/auth/sign-out` → `GET /api/farmers`) | **PASS** | `sign-out=200`, follow-up `GET /api/farmers=401` across both Rounds 1 & 2 |
| CSRF / untrusted `Origin` protection | Dynamic (`Origin: https://evil.example.com`) | **PASS** | Better Auth rejected with **`HTTP 403`** |
| Local `trustedOrigins` scoping | Code & regression test (`auth-security.test.ts`) | **PASS** | `127.0.0.1:3000` is trusted **only** when configured URL is local; never added in production |
| Brute-force / burst rate limiting | Dynamic (7 rapid auth calls from same IP) | **PASS** | Better Auth returned **`HTTP 429`** on Round 3 burst |
| SQL injection resistance | Static `${}` scan + dynamic `"O'Brien; DROP TABLE farmers;--"` | **PASS** | Parameterized `$1..$n` queries everywhere; payload stored literally, table intact |
| Unsafe file upload / storage signing | Dynamic (`POST /api/storage/sign` with `malware.exe`) | **PASS** | Rejected with **`HTTP 503`** (R2 unconfigured) |
| Overpayment / financial tampering | Dynamic (`POST /api/payments` exceeding invoice balance) | **PASS** | Rejected with **`HTTP 400`** |
| Duplicate payment reference | Dynamic (`POST /api/payments` same `reference_number`) | **PASS** | Rejected with **`HTTP 409`** |
| Secret hygiene | Git status & `.gitignore` check | **PASS** | `.env.local` gitignored and never staged or printed |
| RBAC on `/api/inquiries` | Dynamic with default `staff` role | **PASS** | `requireRole(['admin', 'staff'])` allows `staff` (`HTTP 200`); `operator`/other roles blocked per `auth-security.test.ts` |

## Limitations & Recommendations
- Role model currently assigns `'staff'` on public signup (`input: false` prevents privilege escalation to `'admin'`).
- Server-side file storage (Cloudflare R2) and online payment webhooks (Razorpay) are intentionally unconfigured in the local hackathon environment.
- Most module CRUD APIs currently check `requireAuth()` rather than fine-grained per-tenant or per-role matrix policies; tighten before multi-tenant public rollout.
