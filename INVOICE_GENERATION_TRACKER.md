# KrishiFleet OS — Invoice Generation Tracker

Last verified: `2026-12-26` (commit `dbd9cf4`, deployment `dpl_DfBsgGKNCx6u4MN7N9YYFaMfPjFa` — `READY`)

| Item | Endpoint / File | Status | Evidence |
|---|---|---|---|
| Server-side invoice calculation (`subtotal`, `discount`, `tax_rate`, `balance_amount`) | `POST /api/invoices` | `CODE COMPLETE` | Transactional `withTransaction` + `farmer_ledger_entries` insert; unauthenticated live call returns fail-closed |
| Paid invoice tamper guard (`409 Conflict`) | `PATCH /api/invoices` | `CODE COMPLETE` | Rejects silent modification when `paid_amount > 0` |
| Bilingual English/Hindi PDF Print & Download | `src/lib/invoice-pdf.ts` | `PASS` | Unit tested in `i18n-invoice.test.ts` (5/5 pass); `Noto Sans Devanagari` font verified |
| `/demo/billing` PDF language selector + Print/Download | `src/app/demo/billing/page.tsx` | `PASS` | Verified live in browser (`PDF: English` / `PDF: हिंदी`, Print & Download buttons visible) |
| Additive DB migration `004_invoices_field_ops_i18n.sql` | `db/migrations/004_invoices_field_ops_i18n.sql` | `PASS` | Applied cleanly (`0 errors`) on `lively-union-91859306` (`production`/`neondb`, backup `backup-pre-003-004` created first); `invoices.invoice_state` & `user.preferred_language` verified |
| Live production Invoice CRUD & Payment E2E | `POST/GET/PATCH /api/invoices`, `POST /api/payments` | `BLOCKED` | Live `/api/health` confirms `database.schemaReady: false` (`missingAuthTables`) and `auth.configured: false` (`BETTER_AUTH_SECRET` missing) |
