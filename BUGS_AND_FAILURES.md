# Bugs, Failures & Open Issues (`https://krishifleet-os.vercel.app`)

**Audit-only run:** Zero code changes or deployments were performed.

## Production Failures Observed in This Audit
- **0 failing HTTP/API/browser test cases** across all `48` executed `PASS` checks.

## Open Issues & Risks Flagged

| Severity | Issue | Impact | Recommended Action (Not Performed in Audit) |
| --- | --- | --- | --- |
| **HIGH** | Pending production migration `db/migrations/005_jobs_status_lifecycle.sql` | Creating a Field Job with an operator assigned inserts `status='assigned'`, which fails `jobs_status_check` if `005` has not yet been applied on production Neon | Apply additive migration `005` safely after verifying backup branch `backup-pre-003-004` |
| **MEDIUM** | `DATABASE_URL_UNPOOLED` missing in Vercel Production | App runs normally on pooled `DATABASE_URL`; direct unpooled connection unavailable for CLI migrations | Add `DATABASE_URL_UNPOOLED` (Production) in Vercel Settings |
| **LOW** | `pg` v8 SSL mode deprecation warning in Vercel logs | Logged `7` times on `/api/dashboard/stats`, `/api/notifications`, `/api/auth/[...all]` | Use `sslmode=verify-full` in `DATABASE_URL` |
| **LOW** | Optional integrations not configured (`R2_ACCESS_KEY_ID`, `SMTP_HOST`, `RAZORPAY_KEY_ID`) | File uploads, outbound email, and online Razorpay webhooks remain disabled | Configure when needed |
| **LOW** | Full Hindi translation partial on main dashboard body cards | Header, sidebar, `/dashboard/map` header, notifications templates, and EN/HI invoice print HTML translate; dashboard card titles remain English | Optional future i18n polish |
| **LOW** | Server-side binary PDF not implemented | Uses printable Devanagari-safe HTML (`window.print()` / Save-as-PDF) | Optional future enhancement |
