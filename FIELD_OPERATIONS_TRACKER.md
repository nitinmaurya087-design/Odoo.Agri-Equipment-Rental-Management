# KrishiFleet OS — Field Operations Tracker

Last verified: `2026-12-26` (commit `dbd9cf4`, deployment `dpl_DfBsgGKNCx6u4MN7N9YYFaMfPjFa` — `READY`)

| Item | Endpoint / File | Status | Evidence |
|---|---|---|---|
| Strict lifecycle state machine (`draft → scheduled → assigned → in_progress ↔ paused → completed / cancelled`) | `PATCH /api/jobs` | `CODE COMPLETE` | Transactional `FOR UPDATE` row lock; invalid transitions rejected with `409 Conflict` |
| Additive DB migration `004_invoices_field_ops_i18n.sql` | `db/migrations/004_invoices_field_ops_i18n.sql` | `PASS` | Applied cleanly (`0 errors`) on `lively-union-91859306` (`production`/`neondb`, backup `backup-pre-003-004` created first); `jobs.priority` verified |
| Demo GPS map pins & navigation | `/demo/map` | `PASS` | All 24 colored markers + Hindi toolbar/filters verified live, 0 console errors |
| Production Map & GPS (`003_map_gps.sql`) | `/dashboard/map`, `/api/map/locations`, `/api/map/history` | `BLOCKED` | Protected behind auth; live DB missing auth & GPS columns (`schemaReady: false`) |
| Live production Field Operations CRUD E2E | `GET/POST/PATCH /api/jobs` | `BLOCKED` | Blocked by missing `BETTER_AUTH_SECRET` and blank production Neon DB |
| Physical GPS device tracking | Device browser Geolocation | `NOT TESTED` | Requires real GPS-capable device on HTTPS |
