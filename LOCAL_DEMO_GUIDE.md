# KrishiFleet OS — Localhost Hackathon Demo Guide

Run the full **KrishiFleet OS (Dharti Agri Rentals)** application locally against an isolated Docker PostgreSQL database (`krishifleet_local`) with zero dependency on production Neon, Vercel, R2, SMTP, or Razorpay.

## Prerequisites

- **Node.js** 20+
- **Docker Desktop** running locally
- **Git**

## 1. Quick Start (Fresh Clone)

```bash
npm install
```

Create `.env.local` in the project root with local-only values (never commit this file):

```env
DATABASE_URL=postgresql://krishifleet:krishifleet_local@127.0.0.1:5433/krishifleet_local?sslmode=disable
DATABASE_URL_UNPOOLED=postgresql://krishifleet:krishifleet_local@127.0.0.1:5433/krishifleet_local?sslmode=disable
BETTER_AUTH_SECRET=<generate-with: openssl rand -hex 32>
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> Port `5433` is used by default in `docker-compose.yml` to avoid colliding with any existing host PostgreSQL on `5432`.

## 2. One-Command Database Setup & Start

```bash
# Start PostgreSQL container, apply migrations 001–005, and seed Lucknow–Barabanki demo data
npm run local:setup

# Start the development server on http://127.0.0.1:3000
npm run local:dev

# Verify database + Better Auth health in another terminal
npm run local:check
```

For a production-like build locally:

```bash
npm run build
npx next start -H 127.0.0.1 -p 3000
```

### Individual Scripts

| Script | What it does |
| --- | --- |
| `npm run local:db` | Starts `krishifleet-local-pg` (`postgres:16-alpine` on `127.0.0.1:5433`) |
| `npm run local:migrate` | Applies `db/migrations/001`–`005` safely (refuses non-local hosts; tracked in `_local_migrations`) |
| `npm run local:seed` | Seeds idempotent Lucknow–Barabanki sample data (refuses non-local hosts) |
| `npm run local:setup` | Runs `local:db`, `local:migrate`, and `local:seed` in order |
| `npm run local:dev` | Runs `next dev -H 127.0.0.1 -p 3000` |
| `npm run local:check` | Calls `GET http://127.0.0.1:3000/api/health` |

## 3. Sign Up & Sign In

1. Open **http://localhost:3000/signup** or **http://127.0.0.1:3000/signup** (both origins are trusted in local development when `BETTER_AUTH_URL` points to `localhost`/`127.0.0.1`).
2. Create an account (e.g., `judge@krishifleet.local` with any password you choose — no default admin password is committed to this repository).
3. You are automatically signed in and redirected to the authenticated dashboard (`/dashboard`).
4. Sign out and sign back in anytime at `/login`.

> On this pre-seeded local machine, a local test account (`judge@krishifleet.local`) already exists in `krishifleet_local`. On a fresh clone, register a new account on `/signup`.

## 4. What's Seeded (Idempotent)

- **4 villages** (Lucknow–Barabanki belt)
- **4 farmers** with GPS coordinates
- **4 equipment units** with GPS coordinates
- **3 operators** with `tracking_consent = TRUE`
- **4 fields**
- **2 bookings**
- **1 field job**
- **1 invoice**
- **1 public inquiry**

Re-running `npm run local:seed` is safe and will not duplicate records.

## 5. All 17 Business Modules (+ Map & Demo)

Once signed in, operate every module against real local PostgreSQL data inside the Corbel sage/cream/obsidian UI (accessible via the top `PillNavTabs`, the `Modules (17)` button, the floating pill dock, or the bottom links strip on `/dashboard`):

1. Farmers (`/farmers`)
2. Villages & Fields (`/villages`)
3. Bookings (`/bookings`)
4. Scheduling & Allocation (`/scheduling`)
5. Equipment (`/equipment`)
6. Operators (`/operators`)
7. Jobs & Field Work (`/jobs`)
8. Small Tools Rental (`/tools`)
9. Maintenance & Breakdown (`/maintenance`)
10. Fuel / Diesel (`/fuel`)
11. Billing & Invoices (`/invoices`) — bilingual EN/HI invoice generation & PDF print/download
12. Payments & Farmer Dues (`/payments`)
13. Operator Payouts (`/payouts`)
14. Subsidy Tracking (`/subsidy`)
15. Reports & Analytics (`/reports`)
16. Notifications & Alerts (`/notifications`)
17. Settings & System Management (`/settings`)
- **2D/3D GPS Fleet Map:** `/dashboard/map` (and public preview at `/demo/map`)
- **Public Demo Mode:** `/demo` (isolated sample UI, does not touch PostgreSQL)
- **Language Switcher:** English ↔ Hindi (`हिन्दी`) available across the app

## 6. Resetting the Local Database

To wipe **only** the local Docker database and start fresh:

```bash
docker compose down -v
npm run local:setup
```

Both `scripts/local-migrate.mjs` and `scripts/local-seed.mjs` explicitly refuse to run against non-local database hosts.

## 7. Optional Integrations (Not Required for Local Demo)

The following services are optional and intentionally left unconfigured for offline/localhost judging:

- **Cloudflare R2** (`R2_*`) — file/document uploads
- **SMTP Email** (`SMTP_*`) — outbound notification emails
- **Razorpay** (`RAZORPAY_*`) — online payment gateway (manual payment recording works fully locally)

## 8. Known Limitations

- **Physical GPS hardware** is not tested in a desktop browser; the map uses seeded GPS coordinates for equipment, operators, farmers, bookings, and field jobs.
- **Production Vercel deployment** (`https://krishifleet-os.vercel.app`) requires `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and `BETTER_AUTH_SECRET` to be configured in Vercel Production environment variables; this local guide does not modify production infrastructure.
