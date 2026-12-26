'use client'

import { useEffect, useState } from 'react'
import { Plus, Landmark, AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { SubsidyApplication, Equipment } from '@/types/database'
import { formatINR, formatIndianDate, generateCode } from '@/lib/utils'
import { PageHeader, StatCard, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

const STATUS_OPTIONS = [
  'draft',
  'documents_pending',
  'ready_to_submit',
  'submitted',
  'under_review',
  'additional_documents_required',
  'approved',
  'rejected',
  'amount_received',
] as const

export default function SubsidyPage() {
  const [apps, setApps] = useState<SubsidyApplication[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    equipment_id: '',
    machine_name: '',
    brand: '',
    model: '',
    serial_number: '',
    dealer_name: '',
    purchase_date: '',
    purchase_price: '',
    eligible_amount: '',
    subsidy_percentage: '40',
    department_scheme: 'State Agricultural Mechanization Scheme',
    application_ref: '',
    remarks: '',
  })

  async function loadData() {
    const supabase = createClient()
    const [aRes, eRes] = await Promise.all([
      supabase.from('subsidy_applications').select('*').order('created_at', { ascending: false }),
      supabase.from('equipment').select('id, name, brand, model').eq('is_archived', false),
    ])
    setApps((aRes.data as SubsidyApplication[]) || [])
    setEquipment((eRes.data as Equipment[]) || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const supabase = createClient()
    const purchasePrice = Number(form.purchase_price || 0)
    const eligibleAmount = Number(form.eligible_amount || purchasePrice)
    const pct = Number(form.subsidy_percentage || 40)

    await supabase.from('subsidy_applications').insert({
      application_code: generateCode('SUB'),
      equipment_id: form.equipment_id || null,
      machine_name: form.machine_name.trim(),
      brand: form.brand.trim() || null,
      model: form.model.trim() || null,
      serial_number: form.serial_number.trim() || null,
      dealer_name: form.dealer_name.trim() || null,
      purchase_date: form.purchase_date || null,
      purchase_price: purchasePrice,
      eligible_amount: eligibleAmount,
      subsidy_percentage: pct,
      department_scheme: form.department_scheme.trim() || null,
      application_ref: form.application_ref.trim() || null,
      remarks: form.remarks.trim() || null,
      status: 'draft',
    })
    setSaving(false)
    setModalOpen(false)
    loadData()
  }

  async function updateStatus(id: string, status: SubsidyApplication['status']) {
    const supabase = createClient()
    await supabase.from('subsidy_applications').update({ status }).eq('id', id)
    loadData()
  }

  const totalEstimated = apps.reduce(
    (s, a) =>
      s +
      Number(
        a.estimated_subsidy_amount ??
          (Number(a.eligible_amount) * Number(a.subsidy_percentage)) / 100
      ),
    0
  )
  const totalApproved = apps.reduce((s, a) => s + Number(a.approved_amount || 0), 0)
  const totalReceived = apps.reduce((s, a) => s + Number(a.received_amount || 0), 0)

  const previewEstimate =
    (Number(form.eligible_amount || form.purchase_price || 0) *
      Number(form.subsidy_percentage || 40)) /
    100

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subsidy Tracking"
        description="Manage Combine Harvester & machinery subsidy claims with configurable 40% indicative calculation"
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" />
            New Subsidy Application
          </button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
        <p>
          <strong>Disclaimer:</strong> The default <strong>40% subsidy</strong> rate is a
          configurable indicative estimate only and does not guarantee government approval or
          official eligibility. Track officially approved and received amounts separately.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Estimated Eligible" value={formatINR(totalEstimated)} icon={<Landmark className="h-5 w-5" />} accent="cyan" />
        <StatCard label="Officially Approved" value={formatINR(totalApproved)} icon={<Landmark className="h-5 w-5" />} accent="amber" />
        <StatCard label="Amount Received" value={formatINR(totalReceived)} icon={<Landmark className="h-5 w-5" />} accent="emerald" />
      </div>

      {apps.length === 0 ? (
        <EmptyState
          title="No subsidy applications yet"
          description="Add details for a new Combine Harvester or machinery purchase to track your subsidy claim."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4 font-medium">Code</th>
                <th className="p-4 font-medium">Machine</th>
                <th className="p-4 font-medium">Purchase Date</th>
                <th className="p-4 font-medium">Purchase Price</th>
                <th className="p-4 font-medium">Est. Subsidy (%)</th>
                <th className="p-4 font-medium">Approved / Recd.</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Update Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {apps.map((a) => {
                const est =
                  a.estimated_subsidy_amount ??
                  (Number(a.eligible_amount) * Number(a.subsidy_percentage)) / 100
                return (
                  <tr key={a.id}>
                    <td className="p-4 font-mono text-emerald-300">{a.application_code}</td>
                    <td className="p-4 font-medium text-white">
                      {a.machine_name}
                      {a.brand ? ` (${a.brand})` : ''}
                    </td>
                    <td className="p-4 text-slate-400">{formatIndianDate(a.purchase_date)}</td>
                    <td className="p-4 text-white">{formatINR(a.purchase_price)}</td>
                    <td className="p-4 text-cyan-300">
                      {formatINR(est)} ({a.subsidy_percentage}%)
                    </td>
                    <td className="p-4 text-slate-300">
                      {formatINR(a.approved_amount)} / {formatINR(a.received_amount)}
                    </td>
                    <td className="p-4">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="p-4 text-right">
                      <select
                        value={a.status}
                        onChange={(e) =>
                          updateStatus(a.id, e.target.value as SubsidyApplication['status'])
                        }
                        className="rounded-lg border border-white/10 bg-[#0d1424] px-2 py-1 text-[11px] text-white"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Combine Harvester / Subsidy Application">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={form.equipment_id}
              onChange={(e) => {
                const eq = equipment.find((x) => x.id === e.target.value)
                setForm({
                  ...form,
                  equipment_id: e.target.value,
                  machine_name: eq?.name || form.machine_name,
                  brand: eq?.brand || form.brand,
                  model: eq?.model || form.model,
                })
              }}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="">Link Existing Equipment (Optional)</option>
              {equipment.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Machine Name (e.g. Combine Harvester) *"
              value={form.machine_name}
              onChange={(e) => setForm({ ...form, machine_name: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Brand"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Model"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="date"
              placeholder="Purchase Date"
              value={form.purchase_date}
              onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Dealer / Supplier Name"
              value={form.dealer_name}
              onChange={(e) => setForm({ ...form, dealer_name: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              required
              placeholder="Purchase Price (₹) *"
              value={form.purchase_price}
              onChange={(e) =>
                setForm({ ...form, purchase_price: e.target.value, eligible_amount: e.target.value })
              }
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              required
              placeholder="Subsidy % (default 40)"
              value={form.subsidy_percentage}
              onChange={(e) => setForm({ ...form, subsidy_percentage: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="rounded-xl bg-white/5 p-3 flex justify-between text-xs">
            <span className="text-slate-400">Indicative Eligible Subsidy ({form.subsidy_percentage}%):</span>
            <span className="font-bold text-cyan-300">{formatINR(previewEstimate)}</span>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            {saving ? 'Saving...' : 'Save Application'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
