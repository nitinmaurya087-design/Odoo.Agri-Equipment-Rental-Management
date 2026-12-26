# KrishiFleet OS — English ↔ Hindi Language Translation Tracker

Last verified: `2026-12-26` (commit `dbd9cf4`, deployment `dpl_DfBsgGKNCx6u4MN7N9YYFaMfPjFa` — `READY`)

## Core System

| Area | Status | Evidence |
|---|---|---|
| Centralized dictionary (`src/lib/i18n.ts`) | `PASS` | 100% EN/HI key parity verified by `vitest` (`i18n-invoice.test.ts`) |
| Devanagari webfont (`Noto_Sans_Devanagari`) | `PASS` | Loaded in `src/app/layout.tsx` via `next/font/google` |
| Persistence (`localStorage` + `document.documentElement.lang` + cookie) | `PASS` | Verified live across reload on `/demo/billing` and navigation to `/demo/map` |
| Crisp Devanagari `<h1>` shaping (`RiseTitle`) | `PASS` | Fixed word-span animation; verified live `फ्लीट GPS मैप` with zero dotted circles |
| Bilingual Invoice PDF (EN + HI) | `PASS` | Verified via unit tests + live `/demo/billing` controls |
| Proper nouns preserved (names, villages, IDs, invoice nos) | `PASS` | Verified in `i18n-invoice.test.ts` |

## Route-Wise Translation Coverage Audit (Actual Grep Evidence)

| Route | `useLanguage` Wired? | Status | Notes |
|---|---|---|---|
| `DemoShell` (top nav, titles, drawer, `EN \| हिंदी`) | YES | `PASS` | All 9 nav tabs, page titles, demo badge, Sign In translated & verified live |
| `AdminShell` (sidebar, breadcrumb, Sign Out, `EN \| हिंदी`) | YES | `CODE COMPLETE` | All 18 sidebar items translated; live auth blocked by `BETTER_AUTH_SECRET` |
| `/demo/map` (`DemoMapClient.tsx`) | YES | `PASS` | Toolbar, banner, filters, search placeholder translated & verified live |
| `/demo/billing` (`page.tsx`) | YES | `PASS` | Title, KPIs, PDF controls, Record Payment button translated & verified live |
| `/demo/bookings`, `/demo/equipment`, `/demo/farmers`, `/demo/maintenance`, `/demo/operators`, `/demo/reports`, `/demo/settings` | NO (0 refs) | `CODE COMPLETE` (Shell translated; inner page copy still English) | Queued for next i18n pass |
| `/(admin)/*` (17 inner module pages) | NO (0 refs) | `BLOCKED` (Live auth blocked; inner copy still English) | Shell sidebar & header switcher wired |
