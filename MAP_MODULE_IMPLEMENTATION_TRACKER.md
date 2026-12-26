# KrishiFleet OS — Map Module Implementation Tracker

Reference Architecture: SAINIK OS (`ForceViewMapPage.tsx` + `CesiumGlobeViewer.tsx`) adapted for Next.js 16 + Neon PostgreSQL.

| Task | Status | Notes |
|---|---|---|
| Inspect SAINIK OS MapLibre & tile provider architecture | `VERIFIED` | Reused Esri World Imagery, Hybrid overlays, OpenStreetMap, OpenTopoMap, and AWS Terrarium DEM tiles (all zero-API-key). |
| Inspect KrishiFleet OS schema & sidebar | `VERIFIED` | Verified `AdminShell.tsx` and `db/migrations/001_neon_schema.sql`. |
| Safe additive migration `db/migrations/003_map_gps.sql` | `CODE COMPLETE` | Adds nullable lat/lng/accuracy/consent/status columns + `operator_location_updates` history table. Needs applying on target Neon DB `lively-union-91859306`. |
| Shared geo utilities (`src/lib/geo.ts`) | `VERIFIED` | Validated lat/lng, Haversine distance, tracking freshness, accuracy circle polygon (unit tested). |
| Authenticated APIs (`/api/map/locations`, `/api/map/location`) | `CODE COMPLETE` | `requireAuth()`, session-derived operator identity, Zod bounds validation, consent enforcement, zero fake coords. |
| Interactive 2D + 3D MapLibre component (`src/components/map/FleetMapClient.tsx`) | `CODE COMPLETE` | 2D flat + 3D Terrarium DEM terrain tilt/orbit, Street/Satellite/Hybrid/Terrain layers, real browser GPS (`Locate Me` / `Start Tracking` / `Stop Tracking`), honest GPS states, Haversine route line, search & entity filters, details drawer. |
| Route `/dashboard/map` + `AdminShell` sidebar link | `CODE COMPLETE` | Added `Map` nav item linking to `/dashboard/map`. |
| Live production DB test on `lively-union-91859306` | `BLOCKED` | Pending Vercel `DATABASE_URL` / `DATABASE_URL_UNPOOLED` switch + `BETTER_AUTH_SECRET`. |
| Physical GPS device test | `NOT TESTED` | Browser Geolocation implemented; requires physical GPS-capable device on HTTPS. |
