# KrishiFleet OS — English ↔ Hindi Language Translation Tracker

| Area | Status | Evidence |
|---|---|---|
| Centralized dictionary (`src/lib/i18n.ts`) | `PASS` | 100% key parity verified between `en` and `hi` via `vitest` (`i18n-invoice.test.ts`) |
| Devanagari webfont (`Noto_Sans_Devanagari` in `layout.tsx`) | `PASS` | Loaded via `next/font/google`, attached to `<body>` fallback chain |
| Persistence (`localStorage` + `document.documentElement.lang` + cookie) | `CODE COMPLETE` | `LanguageProvider` persists selection across reloads & routes |
| Reusable `EN | हिंदी` toggle (`LanguageSwitcher.tsx`) | `CODE COMPLETE` | Added to `DemoShell` (light) and `AdminShell` (dark) headers |
| Demo navigation, page titles, Billing, and Map toolbar | `CODE COMPLETE` | Wired to `useLanguage()` (`t(...)`) |
| Authenticated `AdminShell` sidebar (18 modules) & breadcrumb | `CODE COMPLETE` | All 18 sidebar items & Sign Out button translated |
| Bilingual Invoice PDF (English & Hindi) | `PASS` | Vector Devanagari rendering verified via unit tests |
| Proper nouns preserved (names, villages, IDs, invoice nos) | `PASS` | Verified in `i18n-invoice.test.ts` |
| Secondary marketing & legacy admin form labels | `PARTIAL` | Core shells, Map, Billing, and shared dictionaries translated; remaining deep form micro-copy queued for next pass |
