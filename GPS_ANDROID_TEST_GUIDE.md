# Physical Android GPS Field Test Procedure

Because desktop/headless environments do not have physical GPS hardware, run this quick 3-minute verification on a real **Android phone (Chrome)** over HTTPS:

## Prerequisites
- Android phone with **Location (High Accuracy)** enabled.
- URL: `https://krishifleet-os.vercel.app/dashboard/map` (HTTPS is required for `navigator.geolocation`).
- Signed-in KrishiFleet OS account with `staff`/`admin` role.

## Steps
1. Open `https://krishifleet-os.vercel.app/dashboard/map` in Chrome on Android.
2. Verify toolbar shows `2D Map`, `3D Terrain`, `Locate Me`, `Start GPS Tracking`, and `Sync GPS to operator`.
3. Tap **`Locate Me`** → when prompted, tap **Allow**.
   - Expected: `GPS Status: GPS Active`, blue glowing `[LIVE GPS]` marker appears, map flies to `zoom: 14`, real `lat, lng (±accuracy m)` and timestamp display.
4. Select an operator in **`Sync GPS to operator`** → tap **`Start GPS Tracking`**.
5. Walk 20–50 meters outdoors and observe live marker movement + `Synced to PostgreSQL.` status.
6. Refresh the page and verify `GET /api/map/history?operator_id=<id>` returns the recorded rows with accurate timestamps and accuracy in meters.
7. Tap **`Stop Tracking`**.
   - Expected: `GPS Status: GPS Stopped`, marker switches to slate **`[LAST KNOWN]`**, and DB `tracking_status` becomes `offline`.
8. Test permission denial: revoke Location permission in Chrome Site Settings → tap **`Locate Me`** → confirm `"Location permission denied..."` banner appears with zero fake coordinates.
