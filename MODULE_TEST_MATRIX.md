# KrishiFleet OS — Module Test Matrix (All 17 Modules + Map)

**Environment:** `http://localhost:3000` · PostgreSQL `krishifleet_local` (`5433`, migrations `001`–`005`)  
**Rule:** Modules missing `PATCH` or `DELETE` endpoints are explicitly marked as partial CRUD rather than falsely reported as full CRUD.

| # | Module | Route | Browser (`HTTP`, Console) | API Methods | Verified DB Operations | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Farmers | `/farmers` | `200`, 0 errors (4 rows, search `4→1`, modal) | `GET`, `POST`, `PATCH`, `DELETE` | Bad payload `400`, `POST 201`, `PATCH 200`, `DELETE` cleanup | **PASS (Full CRUD)** |
| 2 | Villages & Fields | `/villages` | `200`, 0 errors (4 villages) | Villages: `GET`, `POST`, `DELETE`; Fields: `GET`, `POST`, `DELETE` | Bad payload `400`, `POST 201`, `GET 200`, `DELETE 200` | **PASS (No `PATCH`)** |
| 3 | Bookings | `/bookings` | `200`, 0 errors (2 rows) | `GET`, `POST`, `PATCH` | `POST 201`, conflict `409`, `PATCH 200 (approved)` | **PASS (No `DELETE`)** |
| 4 | Scheduling & Allocation | `/scheduling` | `200`, 0 errors (timeline rendered) | `GET`, `POST` | `POST 201`, `GET 200` | **PASS (C/R only)** |
| 5 | Equipment | `/equipment` | `200`, 0 errors (4 machines) | `GET`, `POST`, `DELETE` | `POST 201`, `GET 200`, `DELETE` cleanup | **PASS (No `PATCH`)** |
| 6 | Operators | `/operators` | `200`, 0 errors (3 operators) | `GET`, `POST`, `DELETE` | `POST 201`, `GET 200`, `DELETE` cleanup | **PASS (No `PATCH`)** |
| 7 | Jobs & Field Ops | `/jobs` | `200`, 0 errors (`JOB-LOCAL-001`) | `GET`, `POST`, `PATCH` | `POST 201 (assigned, booking_id)` → `in_progress` → `paused` → `in_progress` → `completed (eligible_for_invoice=true)`, bad transition `409` | **PASS (No `DELETE`)** |
| 8 | Small Tools Rental | `/tools` | `200`, 0 errors | `GET`, `POST` | `POST 201`, `GET 200` | **PASS (C/R only)** |
| 9 | Maintenance & Breakdown | `/maintenance` | `200`, 0 errors (`₹1,850.00`) | `GET`, `POST`, `PATCH` | `POST 201`, `PATCH 200 (resolved)` | **PASS (No `DELETE`)** |
| 10 | Fuel / Diesel | `/fuel` | `200`, 0 errors (`48.50 L`, `₹4,365.00`) | `GET`, `POST`, `DELETE` | `POST 201`, `DELETE 200` | **PASS (No `PATCH`)** |
| 11 | Billing & Invoices | `/invoices` | `200`, 0 errors (`INV-LOCAL-001`, EN/HI Print + Download added) | `GET`, `POST`, `PATCH` | EN/HI `POST 201`, tax & total math verified | **PASS (No `DELETE`)** |
| 12 | Payments & Farmer Dues | `/payments` | `200`, 0 errors | `GET`, `POST` | `POST 201`, dup ref `409`, overpay `400` | **PASS (C/R only)** |
| 13 | Operator Payouts | `/payouts` | `200`, 0 errors (`₹525.00`) | `GET`, `POST` | `POST 201` (`4h × 125 = 500.00`) | **PASS (C/R only)** |
| 14 | Subsidy Tracking | `/subsidy` | `200`, 0 errors | `GET`, `POST` | `POST 201` | **PASS (C/R only)** |
| 15 | Reports & Analytics | `/reports` | `200`, 0 errors (`₹3,750`, `₹1,750`, no `NaN`) | `GET` | `GET 200` (`8–9ms`) | **PASS (Read-only)** |
| 16 | Notifications & Alerts | `/notifications` | `200`, 0 errors (EN/HI templates) | `GET`, `PATCH` | `GET 200`, `PATCH 200 (markAllRead)` | **PASS (R/U)** |
| 17 | Settings | `/settings` | `200`, 0 errors | `GET`, `PUT` | `GET 200`, `PUT 200` (restored original) | **PASS (R/U)** |
| + | Fleet GPS Map | `/dashboard/map` | `200`, 0 errors (`14` markers, `2D`/`3D`, EN/HI header) | `GET`, `POST` | `GET /api/map/locations 200` (`14` coords), unauth `401` | **PASS (HW GPS NOT TESTED)** |
