# KrishiFleet OS — Map Module Implementation Tracker

Reference Architecture: SAINIK OS (`ForceViewMapPage.tsx` + `CesiumGlobeViewer.tsx`) adapted for Next.js 16 + Neon PostgreSQL.

| Task | Status | Notes |
|---|---|---|
| Inspect SAINIK OS MapLibre & tile provider architecture | `PASS` | Reused Esri World Imagery, Hybrid overlays, OpenStreetMap, OpenTopoMap, and AWS Terrarium DEM tiles (all zero-API-key). |
| Inspect KrishiFleet OS schema & sidebar | `PASS` | Verified `AdminShell.tsx`, `src/proxy.ts`, and `db/migrations/001_neon_schema.sql`. |
| Safe additive migration `db/migrations/003_map_gps.sql` | `PASS` | Applied cleanly (`0 errors`) on `lively-union-91859306` (`production`/`neondb`, backup `backup-pre-003-004`). Verified `table_count = 41` (`operator_location_updates` created) and `equipment.latitude`, `operators.tracking_consent`. |
| Shared geo utilities (`src/lib/geo.ts`) | `PASS` | Validated lat/lng, Haversine distance, tracking freshness, accuracy circle polygon (unit tested). |
| Authenticated APIs (`/api/map/locations`, `/api/map/location`, `/api/map/history`) | `CODE COMPLETE` | `requireAuth()`, session-derived operator identity, Zod bounds validation, booking coords via `COALESCE(fields, farmers)`, strict RBAC private coordinate masking, consent enforcement, location history RBAC. |
| Interactive 2D + 3D MapLibre component (`src/components/map/FleetMapClient.tsx`) | `CODE COMPLETE` | 2D flat + 3D Terrarium DEM terrain tilt/orbit, Street/Satellite/Hybrid/Terrain layers, native GeoJSON marker clustering, Equipment/Operator/Farmer/Booking/Job filters, real browser GPS (`Locate Me` / `Start GPS Tracking` / `Stop Tracking`), honest GPS states, 30s polling toggle, Haversine direct route with Clear Route button, details card. |
| Route `/dashboard/map` + `AdminShell` sidebar link | `PASS` | Protected by `src/proxy.ts` (`307` -> `/login?next=%2Fdashboard%2Fmap`), verified live. |
| Unit & validation tests (`geo.test.ts`, `map-api.test.ts`) | `PASS` | Verified coordinate bounds, accuracy checks, stop action, consent privacy rules, Haversine distance. |
| Live production DB test on `lively-union-91859306` | `BLOCKED` | Pending Vercel `DATABASE_URL` / `DATABASE_URL_UNPOOLED` switch + `BETTER_AUTH_SECRET`. |
| Physical GPS device test | `NOT TESTED` | Browser Geolocation implemented; requires physical GPS-capable device on HTTPS. |
| External road routing provider (ETA) | `NOT CONFIGURED` | Straight-line Haversine distance implemented without inventing road ETAs; provider kept replaceable. |
