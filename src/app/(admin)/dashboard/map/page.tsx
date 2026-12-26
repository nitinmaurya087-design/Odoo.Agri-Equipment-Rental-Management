import { DashboardMapHeader } from '@/components/map/DashboardMapHeader'
import { FleetMapClient } from '@/components/map/FleetMapClient'

export const metadata = {
  title: 'Fleet Map (2D / 3D GPS) — KrishiFleet OS',
  description:
    'Live 2D and 3D terrain fleet map for KrishiFleet OS equipment, operators, farmers, and field jobs.',
}

export default function DashboardMapPage() {
  return (
    <div className="space-y-4">
      <DashboardMapHeader />
      <FleetMapClient />
    </div>
  )
}
