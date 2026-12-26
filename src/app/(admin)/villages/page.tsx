'use client'

import { useEffect, useState } from 'react'
import { Plus, MapPin, Layers } from 'lucide-react'
import { Village, Field, Farmer, AreaUnit } from '@/types/database'
import { PageHeader, Modal, EmptyState } from '@/components/ui/DataUI'

export default function VillagesPage() {
  const [villages, setVillages] = useState<Village[]>([])
  const [fields, setFields] = useState<Field[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [villageModal, setVillageModal] = useState(false)
  const [fieldModal, setFieldModal] = useState(false)
  const [vForm, setVForm] = useState({ name: '', taluka: '', district: '', state: 'Maharashtra' })
  const [fForm, setFForm] = useState({ farmer_id: '', village_id: '', field_name: '', area: '1', area_unit: 'acres' as AreaUnit, crop_type: '' })

  async function loadData() {
    const [vRes, fRes, frmRes] = await Promise.all([fetch('/api/villages'), fetch('/api/fields'), fetch('/api/farmers')])
    if (vRes.ok) setVillages((await vRes.json()).data || [])
    if (fRes.ok) setFields((await fRes.json()).data || [])
    if (frmRes.ok) setFarmers((await frmRes.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
    return () => clearTimeout(t)
  }, [])

  async function saveVillage(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/villages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(vForm) })
    setVillageModal(false)
    void loadData()
  }

  async function saveField(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/fields', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...fForm, village_id: fForm.village_id || null, area: Number(fForm.area) }) })
    setFieldModal(false)
    void loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Villages & Fields" description="Manage service villages and agricultural plots" actions={<><button onClick={() => setVillageModal(true)} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white"><MapPin className="inline h-3.5 w-3.5 mr-1" />Add Village</button><button onClick={() => setFieldModal(true)} className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"><Plus className="inline h-3.5 w-3.5 mr-1" />Add Field</button></>} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-semibold text-white">Villages ({villages.length})</h2>
          {villages.map((v) => <div key={v.id} className="rounded-xl bg-white/5 p-3 text-xs"><p className="font-semibold text-white">{v.name}</p><p className="text-slate-400">{v.district}, {v.state}</p></div>)}
        </div>
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-white mb-3"><Layers className="inline h-4 w-4 mr-1 text-emerald-400" />Fields ({fields.length})</h2>
          {fields.length === 0 ? <EmptyState title="No fields yet" description="Register fields to link bookings and jobs." /> : (
            <table className="w-full text-left text-xs"><thead><tr className="border-b border-white/10 text-slate-400"><th className="pb-2">Field</th><th className="pb-2">Area</th><th className="pb-2">Crop</th></tr></thead><tbody>{fields.map((fld) => <tr key={fld.id} className="border-b border-white/5"><td className="py-2.5 text-white">{fld.field_name}</td><td className="py-2.5 text-emerald-300">{fld.area} {fld.area_unit}</td><td className="py-2.5 text-slate-400">{fld.crop_type || '—'}</td></tr>)}</tbody></table>
          )}
        </div>
      </div>
      <Modal open={villageModal} onClose={() => setVillageModal(false)} title="Add Village"><form onSubmit={saveVillage} className="space-y-3"><input required placeholder="Village Name" value={vForm.name} onChange={(e) => setVForm({ ...vForm, name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input required placeholder="District" value={vForm.district} onChange={(e) => setVForm({ ...vForm, district: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save Village</button></form></Modal>
      <Modal open={fieldModal} onClose={() => setFieldModal(false)} title="Add Field"><form onSubmit={saveField} className="space-y-3"><select required value={fForm.farmer_id} onChange={(e) => setFForm({ ...fForm, farmer_id: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"><option value="">Select Farmer *</option>{farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}</select><input required placeholder="Field Name" value={fForm.field_name} onChange={(e) => setFForm({ ...fForm, field_name: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><input type="number" step="0.01" required value={fForm.area} onChange={(e) => setFForm({ ...fForm, area: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white" /><button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950">Save Field</button></form></Modal>
    </div>
  )
}
