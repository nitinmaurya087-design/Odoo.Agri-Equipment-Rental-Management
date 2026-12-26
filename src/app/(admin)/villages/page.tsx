'use client'

import { useEffect, useState } from 'react'
import { Plus, MapPin, Layers } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Village, Field, Farmer, AreaUnit } from '@/types/database'
import { PageHeader, Modal, EmptyState } from '@/components/ui/DataUI'

export default function VillagesPage() {
  const [villages, setVillages] = useState<Village[]>([])
  const [fields, setFields] = useState<Field[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [loading, setLoading] = useState(true)
  const [villageModal, setVillageModal] = useState(false)
  const [fieldModal, setFieldModal] = useState(false)

  const [vForm, setVForm] = useState({ name: '', taluka: '', district: '', state: 'Maharashtra', pincode: '' })
  const [fForm, setFForm] = useState({
    farmer_id: '',
    village_id: '',
    field_name: '',
    survey_number: '',
    area: '1',
    area_unit: 'acres' as AreaUnit,
    crop_type: '',
  })

  async function loadData() {
    setLoading(true)
    const supabase = createClient()
    const [vRes, fRes, frmRes] = await Promise.all([
      supabase.from('villages').select('*').eq('is_archived', false).order('name'),
      supabase
        .from('fields')
        .select('*, farmer:farmers(full_name), village:villages(name)')
        .eq('is_archived', false)
        .order('created_at', { ascending: false }),
      supabase.from('farmers').select('id, full_name').eq('is_archived', false).order('full_name'),
    ])
    setVillages((vRes.data as Village[]) || [])
    setFields((fRes.data as Field[]) || [])
    setFarmers((frmRes.data as Farmer[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function saveVillage(e: React.FormEvent) {
    e.preventDefault()
    const supabase = createClient()
    const { error } = await supabase.from('villages').insert(vForm)
    if (!error) {
      setVillageModal(false)
      setVForm({ name: '', taluka: '', district: '', state: 'Maharashtra', pincode: '' })
      loadData()
    }
  }

  async function saveField(e: React.FormEvent) {
    e.preventDefault()
    const supabase = createClient()
    const { error } = await supabase.from('fields').insert({
      ...fForm,
      village_id: fForm.village_id || null,
      area: Number(fForm.area),
    })
    if (!error) {
      setFieldModal(false)
      setFForm({
        farmer_id: '',
        village_id: '',
        field_name: '',
        survey_number: '',
        area: '1',
        area_unit: 'acres',
        crop_type: '',
      })
      loadData()
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Villages & Fields"
        description="Manage service villages, agricultural plots, and area measurements"
        actions={
          <>
            <button
              onClick={() => setVillageModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              <MapPin className="h-4 w-4 text-cyan-400" />
              Add Village
            </button>
            <button
              onClick={() => setFieldModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              <Plus className="h-4 w-4" />
              Register Field
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-cyan-400" />
            Villages ({villages.length})
          </h2>
          {loading ? (
            <p className="text-xs text-slate-400">Loading...</p>
          ) : villages.length === 0 ? (
            <p className="text-xs text-slate-400">No villages added yet.</p>
          ) : (
            <div className="space-y-2.5">
              {villages.map((v) => (
                <div key={v.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="text-xs font-semibold text-white">{v.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {v.taluka ? `${v.taluka}, ` : ''}
                    {v.district}, {v.state}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5 lg:col-span-2 overflow-x-auto">
          <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Layers className="h-4 w-4 text-emerald-400" />
            Registered Fields ({fields.length})
          </h2>
          {fields.length === 0 ? (
            <EmptyState
              title="No fields registered"
              description="Register agricultural fields to link them with bookings and field jobs."
            />
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="pb-2.5 font-medium">Field Name</th>
                  <th className="pb-2.5 font-medium">Farmer</th>
                  <th className="pb-2.5 font-medium">Village</th>
                  <th className="pb-2.5 font-medium">Area</th>
                  <th className="pb-2.5 font-medium">Crop</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {fields.map((fld) => (
                  <tr key={fld.id} className="hover:bg-white/5">
                    <td className="py-3 font-medium text-white">{fld.field_name}</td>
                    <td className="py-3 text-slate-300">{fld.farmer?.full_name || '—'}</td>
                    <td className="py-3 text-slate-400">{fld.village?.name || '—'}</td>
                    <td className="py-3 text-emerald-300">
                      {fld.area} {fld.area_unit}
                    </td>
                    <td className="py-3 text-slate-300">{fld.crop_type || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal open={villageModal} onClose={() => setVillageModal(false)} title="Add Village">
        <form onSubmit={saveVillage} className="space-y-3">
          <input
            required
            placeholder="Village Name"
            value={vForm.name}
            onChange={(e) => setVForm({ ...vForm, name: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="Taluka / Tehsil"
              value={vForm.taluka}
              onChange={(e) => setVForm({ ...vForm, taluka: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              required
              placeholder="District"
              value={vForm.district}
              onChange={(e) => setVForm({ ...vForm, district: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950"
          >
            Save Village
          </button>
        </form>
      </Modal>

      <Modal open={fieldModal} onClose={() => setFieldModal(false)} title="Register Agricultural Field">
        <form onSubmit={saveField} className="space-y-3">
          <select
            required
            value={fForm.farmer_id}
            onChange={(e) => setFForm({ ...fForm, farmer_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Farmer *</option>
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.full_name}
              </option>
            ))}
          </select>
          <select
            value={fForm.village_id}
            onChange={(e) => setFForm({ ...fForm, village_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Village</option>
            {villages.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Field Name (e.g. North Plot)"
            value={fForm.field_name}
            onChange={(e) => setFForm({ ...fForm, field_name: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.01"
              required
              placeholder="Area"
              value={fForm.area}
              onChange={(e) => setFForm({ ...fForm, area: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <select
              value={fForm.area_unit}
              onChange={(e) => setFForm({ ...fForm, area_unit: e.target.value as AreaUnit })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="acres">Acres</option>
              <option value="hectares">Hectares</option>
              <option value="bigha">Bigha</option>
              <option value="guntha">Guntha</option>
            </select>
          </div>
          <input
            placeholder="Crop Type (e.g. Wheat, Sugarcane)"
            value={fForm.crop_type}
            onChange={(e) => setFForm({ ...fForm, crop_type: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950"
          >
            Save Field
          </button>
        </form>
      </Modal>
    </div>
  )
}
