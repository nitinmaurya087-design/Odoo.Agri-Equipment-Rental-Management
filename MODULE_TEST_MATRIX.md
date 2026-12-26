# KrishiFleet OS — Module Test Matrix (All 17 Modules + Map)

**Environment:** `http://localhost:3000` · PostgreSQL `krishifleet_local` (`5433`, migrations `001`–`005`)  
**Rule:** Modules missing `PATCH` or `DELETE` endpoints are explicitly marked as partial CRUD rather than falsely reported as full CRUD.

| # | Module | Route | Prod Read-Only (`HTTP`, Console) | Local Browser (`HTTP`, Console) | API Methods | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Farmers | `/farmers` | `200`, 0 errors | `200`, 0 errors (4 rows, search `4→1`, modal) | `GET`, `POST`, `PATCH`, `DELETE` | **PASS** |
| 2 | Villages & Fields | `/villages` | `200`, 0 errors | `200`, 0 errors (4 villages) | Villages/Fields: `GET`, `POST`, `DELETE` | **PASS (No `PATCH`)** |
| 3 | Bookings | `/bookings` | `200`, 0 errors | `200`, 0 errors (2 rows) | `GET`, `POST`, `PATCH` | **PASS (No `DELETE`)** |
| 4 | Scheduling & Allocation | `/scheduling` | `200`, 0 errors | `200`, 0 errors (timeline rendered) | `GET`, `POST` | **PASS (C/R only)** |
| 5 | Equipment | `/equipment` | `200`, 0 errors | `200`, 0 errors (4 machines) | `GET`, `POST`, `DELETE` | **PASS (No `PATCH`)** |
| 6 | Operators | `/operators` | `200`, 0 errors | `200`, 0 errors (3 operators) | `GET`, `POST`, `DELETE` | **PASS (No `PATCH`)** |
| 7 | Jobs & Field Ops | `/jobs` | `200`, 0 errors | `200`, 0 errors (`JOB-LOCAL-001`) | `GET`, `POST`, `PATCH` | **PASS locally (`005` pending on prod)** |
| 8 | Small Tools Rental | `/tools` | `200`, 0 errors | `200`, 0 errors | `GET`, `POST` | **PASS (C/R only)** |
| 9 | Maintenance & Breakdown | `/maintenance` | `200`, 0 errors | `200`, 0 errors (`₹1,850.00`) | `GET`, `POST`, `PATCH` | **PASS (No `DELETE`)** |
| 10 | Fuel / Diesel | `/fuel` | `200`, 0 errors | `200`, 0 errors (`48.50 L`, `₹4,365.00`) | `GET`, `POST`, `DELETE` | **PASS (No `PATCH`)** |
| 11 | Billing & Invoices | `/invoices` | `200`, 0 errors | `200`, 0 errors (`INV-LOCAL-001`, ReceiptPrinter, EN/HI Print + Download) | `GET`, `POST`, `PATCH` | **PASS (No `DELETE`)** |
| 12 | Payments & Farmer Dues | `/payments` | `200`, 0 errors | `200`, 0 errors | `GET`, `POST` | **PASS (C/R only)** |
| 13 | Operator Payouts | `/payouts` | `200`, 0 errors | `200`, 0 errors (`₹525.00`) | `GET`, `POST` | **PASS (C/R only)** |
| 14 | Subsidy Tracking | `/subsidy` | `200`, 0 errors | `200`, 0 errors | `GET`, `POST` | **PASS (C/R only)** |
| 15 | Reports & Analytics | `/reports` | `200`, 0 errors | `200`, 0 errors (`₹3,750`, `₹1,750`, no `NaN`) | `GET` | **PASS (Read-only)** |
| 16 | Notifications & Alerts | `/notifications` | `200`, 0 errors | `200`, 0 errors (EN/HI templates) | `GET`, `PATCH` | **PASS (R/U)** |
| 17 | Settings | `/settings` | `200`, 0 errors | `200`, 0 errors | `GET`, `PUT` | **PASS (R/U)** |
| + | Fleet GPS Map | `/dashboard/map` | `200`, 0 errors | `200`, 0 errors (`14` markers, `2D`/`3D`, EN/HI header) | `GET`, `POST` | **PASS (HW GPS NOT TESTED)** |
