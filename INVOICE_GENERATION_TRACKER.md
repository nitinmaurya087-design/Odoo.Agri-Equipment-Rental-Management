# KrishiFleet OS — Invoice Generation Tracker

| Feature | Status | Evidence |
|---|---|---|
| Server-side invoice calculation (`POST`/`PATCH /api/invoices`) | `CODE COMPLETE` | Subtotal, discount, optional `tax_rate` (default `0%` GST-free), `balance_amount`, transactional ledger entry |
| Paid invoice tamper guard (`409 Conflict`) | `CODE COMPLETE` | Rejects silent modification once `paid_amount > 0` |
| Bilingual English/Hindi PDF Print & Download (`src/lib/invoice-pdf.ts`) | `PASS` | Unit tested (`i18n-invoice.test.ts`) with `Noto Sans Devanagari` vector font |
| `/demo/billing` PDF Print / Download + language selector | `CODE COMPLETE` | Integrated with `openPrintableInvoice` & `downloadInvoiceFile` |
| Additive DB migration (`db/migrations/004_invoices_field_ops_i18n.sql`) | `CODE COMPLETE` | Safe `IF NOT EXISTS` columns (`invoice_state`, `tax_rate`, `tax_amount`, `due_date`, `invoice_language`) |
| Live Neon DB invoice & payment E2E | `BLOCKED` | Pending Vercel `DATABASE_URL` / `DATABASE_URL_UNPOOLED` switch to `lively-union-91859306` + `BETTER_AUTH_SECRET` |
