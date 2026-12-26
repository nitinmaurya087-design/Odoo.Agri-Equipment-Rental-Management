import { DemoProvider } from '@/components/demo/DemoContext'
import { DemoShell } from '@/components/demo/DemoShell'

export const metadata = {
  title: 'KrishiFleet OS — Interactive Demo Dashboard (Sample Data)',
  description:
    'Explore the KrishiFleet OS agricultural equipment rental management platform using clearly labelled sample data.',
}

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <DemoProvider>
      <DemoShell>{children}</DemoShell>
    </DemoProvider>
  )
}
