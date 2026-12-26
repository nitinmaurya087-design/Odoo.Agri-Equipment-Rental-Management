import { FleetMapClient } from '@/components/map/FleetMapClient'

export const metadata = {
  title: 'Fleet Map (2D / 3D GPS) — KrishiFleet OS',
  description:
    'Live 2D and 3D terrain fleet map for KrishiFleet OS equipment, operators, farmers, and field jobs.',
}

export default function DashboardMapPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white">Live Fleet &amp; GPS Map</h1>
        <p className="mt-1 text-xs text-slate-400">
          Real stored database coordinates and browser device GPS with explicit operator tracking consent.
        </p>
      </div>
      <FleetMapClient />
    </div>
  )
}
