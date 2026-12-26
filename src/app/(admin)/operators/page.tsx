'use client'

import { useEffect, useState } from 'react'
import { Plus, HardHat, Phone } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Operator } from '@/types/database'
import { generateCode } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'

export default function OperatorsPage() {
  const [operators, setOperators] = useState<Operator[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    experience_years: '2',
    skills: '',
  })

  async function loadData() {
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('operators')
      .select('*')
      .eq('is_archived', false)
      .order('created_at', { ascending: false })
    setOperators((data as Operator[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const supabase = createClient()
    const { error } = await supabase.from('operators').insert({
      operator_code: generateCode('OPR'),
      full_name: form.full_name.trim(),
      mobile: form.mobile.trim(),
      experience_years: Number(form.experience_years),
      skills: form.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status: 'available',
    })
    if (!error) {
      setModalOpen(false)
      setForm({ full_name: '', mobile: '', experience_years: '2', skills: '' })
      loadData()
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operators"
        description="Manage machine operators, expertise, and work availability"
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <Plus className="h-4 w-4" />
            Add Operator
          </button>
        }
      />

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          Loading operators...
        </div>
      ) : operators.length === 0 ? (
        <EmptyState
          title="No operators registered"
          description="Add machine operators to assign them to scheduled bookings and field jobs."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {operators.map((op) => (
            <div key={op.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                    <HardHat className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{op.full_name}</h3>
                    <p className="text-[11px] text-slate-400">{op.operator_code}</p>
                  </div>
                </div>
                <StatusBadge status={op.status} />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {op.mobile}
                </span>
                <span>{op.experience_years} yrs exp</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Machine Operator">
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            required
            placeholder="Full Name *"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <input
            required
            placeholder="Mobile Number *"
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <input
            type="number"
            min="0"
            placeholder="Experience (Years)"
            value={form.experience_years}
            onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <input
            placeholder="Skills (comma separated, e.g. Tractor, Harvester)"
            value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950"
          >
            Save Operator
          </button>
        </form>
      </Modal>
    </div>
  )
}
