# KrishiFleet OS — UI & Responsiveness Report

**Target:** `http://localhost:3000` (Corbel Sage / Cream / Obsidian Design System)  
**Date:** 2026-12-26

| Route | `360×800` | `390×844` | `768×1024` | `1280×800` | `1440×900` | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `/dashboard` | **PASS** (`w=360`, dock `w=297`) | **PASS** (`w=390`, dock `w=297`) | **PASS** (`w=768`, dock `w=297`) | **PASS** (`w=1280`, dock `w=58`) | **PASS** (`w=1440`, dock `w=58`) | `0` overflow, `0` console errors |
| `/dashboard/map` | **PASS** (`w=360`) | **PASS** (`w=390`) | **PASS** (`w=768`) | **PASS** (`w=1280`) | **PASS** (`w=1440`) | `0` overflow, EN/HI title works |
| `/invoices` | Not separately measured | **PASS** (`bodyWidth: 390`; table scrolls in card) | — | — | **PASS** | EN/HI Print + Download added; `RiseTitle` descender & odometer fixed |
| `/bookings` | Not separately measured | **PASS** (`bodyWidth: 390`; table scrolls in card) | — | — | **PASS** | `RiseTitle` descender & odometer fixed |

## Fixes Verified
- Wrapped `.cb-btn` and `.cb-dock-btn` responsive items in Tailwind `<span>` wrappers so CSS specificity never breaks mobile hiding (`3d15a0e`).
- Removed negative `-mb-[.14em]` on `RiseTitle` to prevent descender overlap with sub-page dark cards.
- Centered `Odometer` digits with `flex items-center justify-center` and `min-h-[36px]` capsule to prevent vertical clipping at `390×844`.
