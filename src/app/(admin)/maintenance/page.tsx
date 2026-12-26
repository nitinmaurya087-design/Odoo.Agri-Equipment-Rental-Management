'use client'

import { useEffect, useState } from 'react'
import { Plus, AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { MaintenanceRecord, BreakdownReport, Equipment } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal } from '@/components/ui/DataUI'

export default function MaintenancePage() {
  const [records, setRecords] = useState<MaintenanceRecord[]>([])
  const [breakdowns, setBreakdowns] = useState<BreakdownReport[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [maintModal, setMaintModal] = useState(false)
  const [breakModal, setBreakModal] = useState(false)

  const [mForm, setMForm] = useState({
    equipment_id: '',
    service_type: 'Routine Service',
    service_date: '',
    next_service_date: '',
    labour_cost: '500',
    spare_parts_cost: '0',
    vendor_or_mechanic: '',
  })

  const [bForm, setBForm] = useState({
    equipment_id: '',
    severity: 'high' as 'low' | 'medium' | 'high' | 'critical',
    issue_description: '',
    repair_cost: '0',
  })

  async function loadData() {
    const supabase = createClient()
    const [mRes, bRes, eRes] = await Promise.all([
      supabase
        .from('maintenance_records')
        .select('*, equipment:equipment(name)')
        .order('service_date', { ascending: false }),
      supabase
        .from('breakdown_reports')
        .select('*, equipment:equipment(name)')
        .order('reported_date', { ascending: false }),
      supabase.from('equipment').select('id, name').eq('is_archived', false),
    ])
    setRecords((mRes.data as MaintenanceRecord[]) || [])
    setBreakdowns((bRes.data as BreakdownReport[]) || [])
    setEquipment((eRes.data as Equipment[]) || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function saveMaintenance(e: React.FormEvent) {
    e.preventDefault()
    const labour = Number(mForm.labour_cost)
    const parts = Number(mForm.spare_parts_cost)
    const supabase = createClient()
    await supabase.from('maintenance_records').insert({
      ...mForm,
      next_service_date: mForm.next_service_date || null,
      labour_cost: labour,
      spare_parts_cost: parts,
      total_cost: labour + parts,
      status: 'completed',
    })
    setMaintModal(false)
    loadData()
  }

  async function saveBreakdown(e: React.FormEvent) {
    e.preventDefault()
    const supabase = createClient()
    await supabase.from('breakdown_reports').insert({
      equipment_id: bForm.equipment_id,
      severity: bForm.severity,
      issue_description: bForm.issue_description,
      repair_cost: Number(bForm.repair_cost),
      repair_status: 'reported',
    })
    await supabase.from('equipment').update({ status: 'breakdown' }).eq('id', bForm.equipment_id)
    setBreakModal(false)
    loadData()
  }

  async function resolveBreakdown(b: BreakdownReport) {
    const supabase = createClient()
    await supabase
      .from('breakdown_reports')
      .update({ repair_status: 'resolved', resolved_date: new Date().toISOString() })
      .eq('id', b.id)
    await supabase.from('equipment').update({ status: 'available' }).eq('id', b.equipment_id)
    loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance & Breakdown"
        description="Track preventive servicing, repair expenses, and equipment breakdown alerts"
        actions={
          <>
            <button
              onClick={() => setBreakModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300"
            >
              <AlertTriangle className="h-4 w-4" />
              Report Breakdown
            </button>
            <button
              onClick={() => setMaintModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              <Plus className="h-4 w-4" />
              Log Maintenance
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold text-white mb-4">Breakdown Reports</h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="pb-2.5 font-medium">Equipment</th>
                <th className="pb-2.5 font-medium">Severity</th>
                <th className="pb-2.5 font-medium">Status</th>
                <th className="pb-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {breakdowns.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 text-white">{b.equipment?.name || '—'}</td>
                  <td className="py-3">
                    <StatusBadge status={b.severity} />
                  </td>
                  <td className="py-3">
                    <StatusBadge status={b.repair_status} />
                  </td>
                  <td className="py-3 text-right">
                    {b.repair_status !== 'resolved' && (
                      <button
                        onClick={() => resolveBreakdown(b)}
                        className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-300"
                      >
                        Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="glass-card rounded-2xl p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold text-white mb-4">Service History</h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="pb-2.5 font-medium">Equipment</th>
                <th className="pb-2.5 font-medium">Service</th>
                <th className="pb-2.5 font-medium">Date</th>
                <th className="pb-2.5 font-medium">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {records.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 text-white">{m.equipment?.name || '—'}</td>
                  <td className="py-3 text-slate-300">{m.service_type}</td>
                  <td className="py-3 text-slate-400">{formatIndianDate(m.service_date)}</td>
                  <td className="py-3 font-medium text-amber-300">{formatINR(m.total_cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={maintModal} onClose={() => setMaintModal(false)} title="Log Maintenance Service">
        <form onSubmit={saveMaintenance} className="space-y-3">
          <select
            required
            value={mForm.equipment_id}
            onChange={(e) => setMForm({ ...mForm, equipment_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Equipment *</option>
            {equipment.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Service Type"
            value={mForm.service_type}
            onChange={(e) => setMForm({ ...mForm, service_type: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min="0"
              placeholder="Labour Cost (₹)"
              value={mForm.labour_cost}
              onChange={(e) => setMForm({ ...mForm, labour_cost: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              placeholder="Spare Parts (₹)"
              value={mForm.spare_parts_cost}
              onChange={(e) => setMForm({ ...mForm, spare_parts_cost: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950"
          >
            Save Maintenance
          </button>
        </form>
      </Modal>

      <Modal open={breakModal} onClose={() => setBreakModal(false)} title="Report Equipment Breakdown">
        <form onSubmit={saveBreakdown} className="space-y-3">
          <select
            required
            value={bForm.equipment_id}
            onChange={(e) => setBForm({ ...bForm, equipment_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Equipment *</option>
            {equipment.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.name}
              </option>
            ))}
          </select>
          <select
            value={bForm.severity}
            onChange={(e) =>
              setBForm({ ...bForm, severity: e.target.value as 'low' | 'medium' | 'high' | 'critical' })
            }
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <textarea
            required
            rows={3}
            placeholder="Describe the breakdown issue..."
            value={bForm.issue_description}
            onChange={(e) => setBForm({ ...bForm, issue_description: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-rose-500 py-2 text-xs font-semibold text-white"
          >
            Report Breakdown
          </button>
        </form>
      </Modal>
    </div>
  )
}
