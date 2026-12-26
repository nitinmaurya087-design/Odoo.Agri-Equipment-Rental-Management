'use client'

import { useState, useMemo } from 'react'
import { Plus, HardHat, Briefcase } from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import type { DemoJob } from '@/lib/demo-data'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, DemoModal, SampleNotice } from '@/components/demo/DemoUI'

export default function DemoOperatorsPage() {
  const { operators, jobs, bookings, addOperator, addJob, updateJobStatus } = useDemo()
  const [jobFilter, setJobFilter] = useState('All')
  const [opModal, setOpModal] = useState(false)
  const [jobModal, setJobModal] = useState(false)

  const [opForm, setOpForm] = useState({
    name: '',
    phone: '',
    specialization: 'Tractor & Rotavator',
    experienceYears: '3',
    payoutPerHour: '120',
    village: 'Rampur Kalan',
  })

  const [jobForm, setJobForm] = useState({
    bookingNo: bookings[0]?.bookingNo || '',
    operatorName: operators[0]?.name || '',
    scheduledDate: '2026-12-27',
    areaCovered: '0 / 4 acres',
    notes: '',
  })

  const filteredJobs = useMemo(
    () => (jobFilter === 'All' ? jobs : jobs.filter((j) => j.status === jobFilter)),
    [jobs, jobFilter]
  )

  function handleAddOperator(e: React.FormEvent) {
    e.preventDefault()
    addOperator({
      name: opForm.name.trim(),
      phone: opForm.phone.trim(),
      specialization: opForm.specialization,
      experienceYears: Number(opForm.experienceYears) || 1,
      payoutPerHour: Number(opForm.payoutPerHour) || 100,
      village: opForm.village.trim(),
      status: 'Available',
    })
    setOpModal(false)
  }

  function handleAddJob(e: React.FormEvent) {
    e.preventDefault()
    const b = bookings.find((bk) => bk.bookingNo === jobForm.bookingNo)
    addJob({
      bookingNo: b?.bookingNo || jobForm.bookingNo,
      farmerName: b?.farmerName || 'Sample Farmer',
      village: b?.village || 'Rampur Kalan',
      equipmentName: b?.equipmentName || 'Tractor',
      operatorName: jobForm.operatorName,
      scheduledDate: jobForm.scheduledDate,
      areaCovered: jobForm.areaCovered,
      hoursLogged: 0,
      status: 'Pending',
      notes: jobForm.notes.trim() || undefined,
    })
    setJobModal(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operators & Field Jobs"
        subtitle="Manage trained machine operators, dispatch field jobs, and track completion status."
        action={
          <>
            <button
              type="button"
              onClick={() => setOpModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4 text-emerald-600" />
              Add Operator
            </button>
            <button
              type="button"
              onClick={() => setJobModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Assign Job
            </button>
          </>
        }
      />

      <SampleNotice />

      {/* Operator Roster */}
      <div>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
          <HardHat className="h-4 w-4 text-emerald-600" />
          Operators Roster ({operators.length})
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {operators.map((op) => (
            <div key={op.id} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{op.name}</p>
                  <p className="text-[11px] text-slate-500">{op.code} · {op.village}</p>
                </div>
                <StatusBadge status={op.status} />
              </div>
              <p className="mt-3 text-xs font-medium text-emerald-700">{op.specialization}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
                <div>
                  <p className="text-slate-400">Experience</p>
                  <p className="font-semibold text-slate-800">{op.experienceYears} yrs</p>
                </div>
                <div>
                  <p className="text-slate-400">Payout Rate</p>
                  <p className="font-semibold text-slate-800">{formatINR(op.payoutPerHour)}/hr</p>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">{op.completedJobs} completed jobs</p>
            </div>
          ))}
        </div>
      </div>

      {/* Field Jobs */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Briefcase className="h-4 w-4 text-emerald-600" />
            Field Jobs ({filteredJobs.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Pending', 'In Progress', 'Completed'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setJobFilter(st)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                  jobFilter === st
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Job</th>
                <th className="px-4 py-3">Farmer / Village</th>
                <th className="px-4 py-3">Equipment & Operator</th>
                <th className="px-4 py-3">Scheduled</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredJobs.map((j) => (
                <tr key={j.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{j.jobNo}</p>
                    <p className="text-[11px] text-slate-400">{j.bookingNo}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-800">{j.farmerName}</p>
                    <p className="text-[11px] text-slate-400">{j.village}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-slate-800">{j.equipmentName}</p>
                    <p className="text-[11px] text-slate-400">{j.operatorName}</p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">{j.scheduledDate}</td>
                  <td className="px-4 py-3.5 text-slate-700">
                    <p>{j.areaCovered}</p>
                    <p className="text-[11px] text-slate-400">{j.hoursLogged} hrs logged</p>
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge status={j.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <select
                      value={j.status}
                      onChange={(e) => updateJobStatus(j.id, e.target.value as DemoJob['status'])}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Operator Modal */}
      <DemoModal open={opModal} title="Add Operator (Demo)" onClose={() => setOpModal(false)}>
        <form onSubmit={handleAddOperator} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              required
              value={opForm.name}
              onChange={(e) => setOpForm({ ...opForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              placeholder="e.g. Rajesh Verma (Sample)"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile *</label>
              <input
                required
                value={opForm.phone}
                onChange={(e) => setOpForm({ ...opForm, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Village</label>
              <input
                value={opForm.village}
                onChange={(e) => setOpForm({ ...opForm, village: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Specialization</label>
              <input
                value={opForm.specialization}
                onChange={(e) => setOpForm({ ...opForm, specialization: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payout / Hour (₹)</label>
              <input
                type="number"
                value={opForm.payoutPerHour}
                onChange={(e) => setOpForm({ ...opForm, payoutPerHour: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600">Cancel</button>
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">Add Operator</button>
          </div>
        </form>
      </DemoModal>

      {/* Assign Job Modal */}
      <DemoModal open={jobModal} title="Assign Field Job (Demo)" onClose={() => setJobModal(false)}>
        <form onSubmit={handleAddJob} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Booking Reference *</label>
            <select
              value={jobForm.bookingNo}
              onChange={(e) => setJobForm({ ...jobForm, bookingNo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            >
              {bookings.map((b) => (
                <option key={b.id} value={b.bookingNo}>{b.bookingNo} — {b.farmerName} ({b.equipmentName})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Operator *</label>
              <select
                value={jobForm.operatorName}
                onChange={(e) => setJobForm({ ...jobForm, operatorName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              >
                {operators.map((op) => (
                  <option key={op.id} value={op.name}>{op.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Scheduled Date</label>
              <input
                type="date"
                value={jobForm.scheduledDate}
                onChange={(e) => setJobForm({ ...jobForm, scheduledDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target Area</label>
            <input
              value={jobForm.areaCovered}
              onChange={(e) => setJobForm({ ...jobForm, areaCovered: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={jobForm.notes}
              onChange={(e) => setJobForm({ ...jobForm, notes: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setJobModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600">Cancel</button>
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">Assign Job</button>
          </div>
        </form>
      </DemoModal>
    </div>
  )
}
