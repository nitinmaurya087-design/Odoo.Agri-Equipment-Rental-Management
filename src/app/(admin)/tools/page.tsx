'use client'

import { useEffect, useState } from 'react'
import { Plus, Wrench } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { SmallTool, ToolRental, Farmer } from '@/types/database'
import { formatINR, formatIndianDate, generateCode } from '@/lib/utils'
import { PageHeader, StatusBadge, Modal } from '@/components/ui/DataUI'

export default function ToolsPage() {
  const [tools, setTools] = useState<SmallTool[]>([])
  const [rentals, setRentals] = useState<ToolRental[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [toolModal, setToolModal] = useState(false)
  const [rentalModal, setRentalModal] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [tForm, setTForm] = useState({
    name: '',
    category: 'Sprayer',
    total_quantity: '5',
    daily_rate: '150',
    deposit_amount: '500',
  })

  const [rForm, setRForm] = useState({
    tool_id: '',
    farmer_id: '',
    quantity: '1',
    expected_return_date: '',
  })

  async function loadData() {
    const supabase = createClient()
    const [tRes, rRes, fRes] = await Promise.all([
      supabase.from('small_tools').select('*').eq('status', 'active').order('name'),
      supabase
        .from('tool_rentals')
        .select('*, tool:small_tools(name), farmer:farmers(full_name)')
        .order('created_at', { ascending: false }),
      supabase.from('farmers').select('id, full_name').eq('is_archived', false),
    ])
    setTools((tRes.data as SmallTool[]) || [])
    setRentals((rRes.data as ToolRental[]) || [])
    setFarmers((fRes.data as Farmer[]) || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function createTool(e: React.FormEvent) {
    e.preventDefault()
    const qty = Number(tForm.total_quantity)
    const supabase = createClient()
    await supabase.from('small_tools').insert({
      tool_code: generateCode('TL'),
      name: tForm.name.trim(),
      category: tForm.category,
      total_quantity: qty,
      available_quantity: qty,
      daily_rate: Number(tForm.daily_rate),
      deposit_amount: Number(tForm.deposit_amount),
      condition: 'good',
      status: 'active',
    })
    setToolModal(false)
    loadData()
  }

  async function createRental(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const qty = Number(rForm.quantity)
    const tool = tools.find((t) => t.id === rForm.tool_id)
    if (!tool) return
    if (qty > tool.available_quantity) {
      setError(`Only ${tool.available_quantity} units available in stock.`)
      return
    }
    const supabase = createClient()
    const { error: insErr } = await supabase.from('tool_rentals').insert({
      rental_code: generateCode('TR'),
      tool_id: rForm.tool_id,
      farmer_id: rForm.farmer_id,
      quantity: qty,
      expected_return_date: rForm.expected_return_date,
      daily_rate: tool.daily_rate,
      total_charge: tool.daily_rate * qty,
      deposit_paid: tool.deposit_amount * qty,
      status: 'rented',
    })
    if (!insErr) {
      await supabase
        .from('small_tools')
        .update({ available_quantity: tool.available_quantity - qty })
        .eq('id', tool.id)
      setRentalModal(false)
      loadData()
    }
  }

  async function returnTool(rental: ToolRental) {
    const supabase = createClient()
    await supabase
      .from('tool_rentals')
      .update({ status: 'returned', actual_return_date: new Date().toISOString().slice(0, 10) })
      .eq('id', rental.id)
    const tool = tools.find((t) => t.id === rental.tool_id)
    if (tool) {
      await supabase
        .from('small_tools')
        .update({ available_quantity: Math.min(tool.total_quantity, tool.available_quantity + rental.quantity) })
        .eq('id', tool.id)
    }
    loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Small Tools Rental"
        description="Manage hand tools, sprayers, accessories, and stock-validated rentals"
        actions={
          <>
            <button
              onClick={() => setToolModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white"
            >
              <Wrench className="h-4 w-4 text-cyan-400" />
              Add Tool
            </button>
            <button
              onClick={() => {
                setError(null)
                setRentalModal(true)
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              <Plus className="h-4 w-4" />
              Rent Tool
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {tools.map((t) => (
          <div key={t.id} className="glass-card rounded-2xl p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-semibold text-white">{t.name}</h3>
                <p className="text-[11px] text-slate-400">{t.category}</p>
              </div>
              <StatusBadge status={t.condition} />
            </div>
            <div className="flex justify-between text-xs pt-2 border-t border-white/10">
              <span className="text-slate-400">
                Stock: <strong className="text-emerald-300">{t.available_quantity}</strong> / {t.total_quantity}
              </span>
              <span className="font-semibold text-white">{formatINR(t.daily_rate)}/day</span>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-card rounded-2xl p-5 overflow-x-auto">
        <h2 className="text-sm font-semibold text-white mb-4">Tool Rentals</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-slate-400">
              <th className="pb-2.5 font-medium">Code</th>
              <th className="pb-2.5 font-medium">Tool</th>
              <th className="pb-2.5 font-medium">Farmer</th>
              <th className="pb-2.5 font-medium">Qty</th>
              <th className="pb-2.5 font-medium">Expected Return</th>
              <th className="pb-2.5 font-medium">Status</th>
              <th className="pb-2.5 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rentals.map((r) => (
              <tr key={r.id}>
                <td className="py-3 font-mono text-emerald-300">{r.rental_code}</td>
                <td className="py-3 text-white">{r.tool?.name || '—'}</td>
                <td className="py-3 text-slate-300">{r.farmer?.full_name || '—'}</td>
                <td className="py-3 text-slate-300">{r.quantity}</td>
                <td className="py-3 text-slate-400">{formatIndianDate(r.expected_return_date)}</td>
                <td className="py-3">
                  <StatusBadge status={r.status} />
                </td>
                <td className="py-3 text-right">
                  {r.status === 'rented' && (
                    <button
                      onClick={() => returnTool(r)}
                      className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-300"
                    >
                      Mark Returned
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={toolModal} onClose={() => setToolModal(false)} title="Add Small Tool">
        <form onSubmit={createTool} className="space-y-3">
          <input
            required
            placeholder="Tool Name"
            value={tForm.name}
            onChange={(e) => setTForm({ ...tForm, name: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              min="1"
              placeholder="Quantity"
              value={tForm.total_quantity}
              onChange={(e) => setTForm({ ...tForm, total_quantity: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              placeholder="Rate/Day (₹)"
              value={tForm.daily_rate}
              onChange={(e) => setTForm({ ...tForm, daily_rate: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              placeholder="Deposit (₹)"
              value={tForm.deposit_amount}
              onChange={(e) => setTForm({ ...tForm, deposit_amount: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950"
          >
            Save Tool
          </button>
        </form>
      </Modal>

      <Modal open={rentalModal} onClose={() => setRentalModal(false)} title="Rent Small Tool">
        <form onSubmit={createRental} className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <select
            required
            value={rForm.tool_id}
            onChange={(e) => setRForm({ ...rForm, tool_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Tool *</option>
            {tools.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.available_quantity} avail)
              </option>
            ))}
          </select>
          <select
            required
            value={rForm.farmer_id}
            onChange={(e) => setRForm({ ...rForm, farmer_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Farmer *</option>
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.full_name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min="1"
              required
              value={rForm.quantity}
              onChange={(e) => setRForm({ ...rForm, quantity: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="date"
              required
              value={rForm.expected_return_date}
              onChange={(e) => setRForm({ ...rForm, expected_return_date: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950"
          >
            Issue Tool Rental
          </button>
        </form>
      </Modal>
    </div>
  )
}
