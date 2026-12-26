# KrishiFleet OS — Field Operations Tracker

| Feature | Status | Evidence |
|---|---|---|
| Strict lifecycle state machine (`src/app/api/jobs/route.ts`) | `CODE COMPLETE` | Enforces `draft → scheduled → assigned → in_progress ↔ paused → completed` / `cancelled`; rejects invalid transitions with `409 Conflict` |
| Transactional row locking (`FOR UPDATE`) | `CODE COMPLETE` | Prevents concurrent race conditions during status transitions |
| Additive DB migration (`db/migrations/004_invoices_field_ops_i18n.sql`) | `CODE COMPLETE` | Adds `priority`, `started_at`, `completed_at`, `completion_remarks`, `eligible_for_invoice`, `booking_id` |
| GPS map integration (`/demo/map` + `/dashboard/map`) | `PASS` (`/demo/map`) | Live MapLibre markers verified in browser; `/dashboard/map` protected behind auth |
| Live Neon DB field operation E2E | `BLOCKED` | Pending Vercel DB switch to `lively-union-91859306` + `BETTER_AUTH_SECRET` |
