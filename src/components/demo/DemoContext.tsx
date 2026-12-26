'use client'

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import {
  INITIAL_DEMO_ACTIVITIES,
  INITIAL_DEMO_BOOKINGS,
  INITIAL_DEMO_EQUIPMENT,
  INITIAL_DEMO_FARMERS,
  INITIAL_DEMO_INVOICES,
  INITIAL_DEMO_JOBS,
  INITIAL_DEMO_MAINTENANCE,
  INITIAL_DEMO_OPERATORS,
  INITIAL_DEMO_PAYMENTS,
  INITIAL_DEMO_SETTINGS,
  type DemoActivity,
  type DemoBooking,
  type DemoEquipment,
  type DemoFarmer,
  type DemoInvoice,
  type DemoJob,
  type DemoMaintenance,
  type DemoOperator,
  type DemoPayment,
  type DemoSettings,
} from '@/lib/demo-data'

interface DemoContextValue {
  farmers: DemoFarmer[]
  equipment: DemoEquipment[]
  bookings: DemoBooking[]
  operators: DemoOperator[]
  jobs: DemoJob[]
  invoices: DemoInvoice[]
  payments: DemoPayment[]
  maintenance: DemoMaintenance[]
  activities: DemoActivity[]
  settings: DemoSettings
  toast: string | null
  clearToast: () => void
  showToast: (msg: string) => void
  addFarmer: (farmer: Omit<DemoFarmer, 'id' | 'code' | 'totalSpent' | 'pendingDues' | 'joinedDate'>) => void
  updateFarmer: (id: string, patch: Partial<DemoFarmer>) => void
  deleteFarmer: (id: string) => void
  addEquipment: (item: Omit<DemoEquipment, 'id' | 'code' | 'utilizationPct' | 'hoursRun'>) => void
  updateEquipment: (id: string, patch: Partial<DemoEquipment>) => void
  addBooking: (booking: Omit<DemoBooking, 'id' | 'bookingNo'>) => { ok: boolean; error?: string }
  updateBookingStatus: (id: string, status: DemoBooking['status']) => void
  addOperator: (op: Omit<DemoOperator, 'id' | 'code' | 'completedJobs'>) => void
  addJob: (job: Omit<DemoJob, 'id' | 'jobNo'>) => void
  updateJobStatus: (id: string, status: DemoJob['status']) => void
  addInvoice: (inv: Omit<DemoInvoice, 'id' | 'invoiceNo'>) => void
  recordPayment: (invoiceId: string, amount: number, method: DemoPayment['method'], reference: string) => { ok: boolean; error?: string }
  addMaintenance: (ticket: Omit<DemoMaintenance, 'id' | 'ticketNo'>) => { ok: boolean; error?: string }
  updateMaintenance: (id: string, patch: Partial<Omit<DemoMaintenance, 'id' | 'ticketNo'>>) => { ok: boolean; error?: string }
  updateMaintenanceStatus: (id: string, status: DemoMaintenance['status']) => void
  deleteMaintenance: (id: string) => void
  updateSettings: (patch: Partial<DemoSettings>) => void
  resetDemoData: () => void
}

const DemoContext = createContext<DemoContextValue | null>(null)

export function DemoProvider({ children }: { children: ReactNode }) {
  const [farmers, setFarmers] = useState<DemoFarmer[]>(INITIAL_DEMO_FARMERS)
  const [equipment, setEquipment] = useState<DemoEquipment[]>(INITIAL_DEMO_EQUIPMENT)
  const [bookings, setBookings] = useState<DemoBooking[]>(INITIAL_DEMO_BOOKINGS)
  const [operators, setOperators] = useState<DemoOperator[]>(INITIAL_DEMO_OPERATORS)
  const [jobs, setJobs] = useState<DemoJob[]>(INITIAL_DEMO_JOBS)
  const [invoices, setInvoices] = useState<DemoInvoice[]>(INITIAL_DEMO_INVOICES)
  const [payments, setPayments] = useState<DemoPayment[]>(INITIAL_DEMO_PAYMENTS)
  const [maintenance, setMaintenance] = useState<DemoMaintenance[]>(INITIAL_DEMO_MAINTENANCE)
  const [activities, setActivities] = useState<DemoActivity[]>(INITIAL_DEMO_ACTIVITIES)
  const [settings, setSettings] = useState<DemoSettings>(INITIAL_DEMO_SETTINGS)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev))
    }, 3800)
  }, [])

  const clearToast = useCallback(() => setToast(null), [])

  const pushActivity = useCallback((title: string, detail: string, kind: DemoActivity['kind']) => {
    setActivities((prev) => [
      { id: `act-${Date.now()}`, time: 'Just now', title, detail, kind },
      ...prev.slice(0, 9),
    ])
  }, [])

  const addFarmer: DemoContextValue['addFarmer'] = useCallback(
    (farmer) => {
      const nextNum = 1001 + farmers.length
      const created: DemoFarmer = {
        ...farmer,
        id: `f-${Date.now()}`,
        code: `FRM-${nextNum}`,
        totalSpent: 0,
        pendingDues: 0,
        joinedDate: '2026-12-26',
      }
      setFarmers((prev) => [created, ...prev])
      pushActivity('Farmer added (Demo)', `${created.name} registered in ${created.village}.`, 'farmer')
      showToast(`Demo farmer "${created.name}" added locally. Production database unchanged.`)
    },
    [farmers.length, pushActivity, showToast]
  )

  const updateFarmer: DemoContextValue['updateFarmer'] = useCallback(
    (id, patch) => {
      setFarmers((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
      showToast('Demo farmer record updated locally.')
    },
    [showToast]
  )

  const deleteFarmer: DemoContextValue['deleteFarmer'] = useCallback(
    (id) => {
      setFarmers((prev) => prev.filter((f) => f.id !== id))
      showToast('Demo farmer removed from preview list.')
    },
    [showToast]
  )

  const addEquipment: DemoContextValue['addEquipment'] = useCallback(
    (item) => {
      const nextNum = String(equipment.length + 1).padStart(2, '0')
      const created: DemoEquipment = {
        ...item,
        id: `e-${Date.now()}`,
        code: `EQP-${nextNum}`,
        utilizationPct: 0,
        hoursRun: 0,
      }
      setEquipment((prev) => [created, ...prev])
      pushActivity('Equipment added (Demo)', `${created.name} added to demo fleet.`, 'booking')
      showToast(`Demo equipment "${created.name}" added locally.`)
    },
    [equipment.length, pushActivity, showToast]
  )

  const updateEquipment: DemoContextValue['updateEquipment'] = useCallback(
    (id, patch) => {
      setEquipment((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)))
      showToast('Demo equipment status updated locally.')
    },
    [showToast]
  )

  const addBooking: DemoContextValue['addBooking'] = useCallback(
    (booking) => {
      const targetEquip = equipment.find((e) => e.id === booking.equipmentId)
      if (targetEquip?.status === 'In Maintenance') {
        return {
          ok: false,
          error: `${targetEquip.name} is currently in maintenance and cannot be booked.`,
        }
      }
      const conflict = bookings.find(
        (b) =>
          b.equipmentId === booking.equipmentId &&
          b.startDate === booking.startDate &&
          b.status !== 'Cancelled' &&
          b.status !== 'Completed'
      )
      if (conflict) {
        return {
          ok: false,
          error: `Schedule conflict: already booked on ${booking.startDate} (${conflict.bookingNo}).`,
        }
      }

      const nextNo = `BKG-2026-${String(41 + bookings.length).padStart(3, '0')}`
      const created: DemoBooking = {
        ...booking,
        id: `b-${Date.now()}`,
        bookingNo: nextNo,
      }
      setBookings((prev) => [created, ...prev])
      if (booking.status === 'Confirmed' || booking.status === 'In Progress') {
        setEquipment((prev) =>
          prev.map((e) => (e.id === booking.equipmentId ? { ...e, status: 'Booked' } : e))
        )
      }
      pushActivity(
        'Booking created (Demo)',
        `${created.bookingNo}: ${created.equipmentName} for ${created.farmerName}.`,
        'booking'
      )
      showToast(`Demo booking ${created.bookingNo} created (sample data only).`)
      return { ok: true }
    },
    [bookings, equipment, pushActivity, showToast]
  )

  const updateBookingStatus: DemoContextValue['updateBookingStatus'] = useCallback(
    (id, status) => {
      const found = bookings.find((b) => b.id === id)
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)))
      if (found && (status === 'Completed' || status === 'Cancelled')) {
        setEquipment((prev) =>
          prev.map((e) =>
            e.id === found.equipmentId && e.status === 'Booked' ? { ...e, status: 'Available' } : e
          )
        )
      }
      showToast(`Booking status changed to ${status} (demo mode).`)
    },
    [bookings, showToast]
  )

  const addOperator: DemoContextValue['addOperator'] = useCallback(
    (op) => {
      const created: DemoOperator = {
        ...op,
        id: `o-${Date.now()}`,
        code: `OPR-${101 + operators.length}`,
        completedJobs: 0,
      }
      setOperators((prev) => [created, ...prev])
      showToast(`Demo operator "${created.name}" added locally.`)
    },
    [operators.length, showToast]
  )

  const addJob: DemoContextValue['addJob'] = useCallback(
    (job) => {
      const created: DemoJob = {
        ...job,
        id: `j-${Date.now()}`,
        jobNo: `JOB-${301 + jobs.length}`,
      }
      setJobs((prev) => [created, ...prev])
      pushActivity('Field job assigned (Demo)', `${created.jobNo} assigned to ${created.operatorName}.`, 'job')
      showToast(`Demo job ${created.jobNo} created locally.`)
    },
    [jobs.length, pushActivity, showToast]
  )

  const updateJobStatus: DemoContextValue['updateJobStatus'] = useCallback(
    (id, status) => {
      setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status } : j)))
      showToast(`Job marked ${status} (demo mode).`)
    },
    [showToast]
  )

  const addInvoice: DemoContextValue['addInvoice'] = useCallback(
    (inv) => {
      const created: DemoInvoice = {
        ...inv,
        id: `inv-${Date.now()}`,
        invoiceNo: `INV-2026-${101 + invoices.length}`,
      }
      setInvoices((prev) => [created, ...prev])
      pushActivity('Invoice generated (Demo)', `${created.invoiceNo} for ${created.farmerName}.`, 'payment')
      showToast(`Demo invoice ${created.invoiceNo} generated locally.`)
    },
    [invoices.length, pushActivity, showToast]
  )

  const recordPayment: DemoContextValue['recordPayment'] = useCallback(
    (invoiceId, amount, method, reference) => {
      const inv = invoices.find((i) => i.id === invoiceId)
      if (!inv) return { ok: false, error: 'Invoice not found.' }
      const remaining = Math.max(0, inv.total - inv.paidAmount)
      if (amount <= 0) return { ok: false, error: 'Payment amount must be greater than ₹0.' }
      if (amount > remaining) {
        return { ok: false, error: `Amount exceeds remaining balance of ₹${remaining.toLocaleString('en-IN')}.` }
      }
      const nextPaid = inv.paidAmount + amount
      const nextStatus: DemoInvoice['status'] = nextPaid >= inv.total ? 'Paid' : 'Partial'

      setInvoices((prev) =>
        prev.map((i) => (i.id === invoiceId ? { ...i, paidAmount: nextPaid, status: nextStatus } : i))
      )
      setBookings((prev) =>
        prev.map((b) =>
          b.bookingNo === inv.bookingNo
            ? { ...b, paymentStatus: nextPaid >= inv.total ? 'Paid' : 'Partial' }
            : b
        )
      )
      setFarmers((prev) =>
        prev.map((f) =>
          f.name === inv.farmerName
            ? { ...f, pendingDues: Math.max(0, f.pendingDues - amount) }
            : f
        )
      )
      setPayments((prev) => [
        {
          id: `p-${Date.now()}`,
          receiptNo: `RCP-${501 + prev.length}`,
          invoiceNo: inv.invoiceNo,
          farmerName: inv.farmerName,
          date: '2026-12-26',
          amount,
          method,
          reference: reference || `${method} Demo Entry`,
        },
        ...prev,
      ])
      pushActivity(
        'Payment recorded (Demo)',
        `₹${amount.toLocaleString('en-IN')} (${method}) applied to ${inv.invoiceNo}.`,
        'payment'
      )
      showToast(`Demo payment of ₹${amount.toLocaleString('en-IN')} recorded locally.`)
      return { ok: true }
    },
    [invoices, pushActivity, showToast]
  )

  const addMaintenance: DemoContextValue['addMaintenance'] = useCallback(
    (ticket) => {
      if (ticket.status !== 'Resolved') {
        const duplicate = maintenance.find(
          (m) => m.equipmentId === ticket.equipmentId && m.status !== 'Resolved'
        )
        if (duplicate) {
          return {
            ok: false,
            error: `An active maintenance ticket (${duplicate.ticketNo}) already exists for ${ticket.equipmentName}. Update or resolve it first.`,
          }
        }
      }
      const maxNum = maintenance.reduce((max, m) => {
        const num = Number(m.ticketNo.replace('MNT-', ''))
        return Number.isFinite(num) ? Math.max(max, num) : max
      }, 200)
      const created: DemoMaintenance = {
        ...ticket,
        id: `m-${Date.now()}`,
        ticketNo: `MNT-${maxNum + 1}`,
      }
      setMaintenance((prev) => [created, ...prev])
      if (ticket.status !== 'Resolved') {
        setEquipment((prev) =>
          prev.map((e) => (e.id === ticket.equipmentId ? { ...e, status: 'In Maintenance' } : e))
        )
      }
      pushActivity('Maintenance logged (Demo)', `${created.ticketNo} for ${created.equipmentName}.`, 'maintenance')
      showToast(`Demo maintenance ticket ${created.ticketNo} logged.`)
      return { ok: true }
    },
    [maintenance, pushActivity, showToast]
  )

  const updateMaintenance: DemoContextValue['updateMaintenance'] = useCallback(
    (id, patch) => {
      const target = maintenance.find((m) => m.id === id)
      if (!target) return { ok: false, error: 'Maintenance ticket not found.' }
      const nextReported = patch.reportedDate ?? target.reportedDate
      const nextService = patch.nextServiceDate ?? target.nextServiceDate
      if (nextService < nextReported) {
        return {
          ok: false,
          error: 'Next service date cannot be earlier than the reported date.',
        }
      }
      const nextCost = patch.cost ?? target.cost
      if (!Number.isFinite(nextCost) || nextCost < 0) {
        return { ok: false, error: 'Maintenance cost must be ₹0 or greater.' }
      }
      const nextStatus = patch.status ?? target.status
      setMaintenance((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
      if (nextStatus === 'Resolved') {
        const hasOtherOpen = maintenance.some(
          (m) => m.id !== id && m.equipmentId === target.equipmentId && m.status !== 'Resolved'
        )
        if (!hasOtherOpen) {
          setEquipment((prev) =>
            prev.map((e) => (e.id === target.equipmentId ? { ...e, status: 'Available' } : e))
          )
        }
      } else {
        setEquipment((prev) =>
          prev.map((e) => (e.id === target.equipmentId ? { ...e, status: 'In Maintenance' } : e))
        )
      }
      showToast(`Maintenance ticket ${target.ticketNo} updated (demo mode).`)
      return { ok: true }
    },
    [maintenance, showToast]
  )

  const updateMaintenanceStatus: DemoContextValue['updateMaintenanceStatus'] = useCallback(
    (id, status) => {
      const found = maintenance.find((m) => m.id === id)
      if (!found) return
      if (found.status === 'Resolved' && status === 'Resolved') return
      setMaintenance((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)))
      if (status === 'Resolved') {
        const hasOtherOpen = maintenance.some(
          (m) => m.id !== id && m.equipmentId === found.equipmentId && m.status !== 'Resolved'
        )
        if (!hasOtherOpen) {
          setEquipment((prev) =>
            prev.map((e) => (e.id === found.equipmentId ? { ...e, status: 'Available' } : e))
          )
        }
      } else {
        setEquipment((prev) =>
          prev.map((e) => (e.id === found.equipmentId ? { ...e, status: 'In Maintenance' } : e))
        )
      }
      showToast(`Maintenance ticket ${found.ticketNo} updated to ${status} (demo mode).`)
    },
    [maintenance, showToast]
  )

  const deleteMaintenance: DemoContextValue['deleteMaintenance'] = useCallback(
    (id) => {
      const found = maintenance.find((m) => m.id === id)
      if (!found) return
      const remaining = maintenance.filter((m) => m.id !== id)
      setMaintenance(remaining)
      const hasOtherOpen = remaining.some(
        (m) => m.equipmentId === found.equipmentId && m.status !== 'Resolved'
      )
      if (!hasOtherOpen && found.status !== 'Resolved') {
        setEquipment((prev) =>
          prev.map((e) =>
            e.id === found.equipmentId && e.status === 'In Maintenance'
              ? { ...e, status: 'Available' }
              : e
          )
        )
      }
      showToast(`Demo maintenance ticket ${found.ticketNo} deleted.`)
    },
    [maintenance, showToast]
  )

  const updateSettings: DemoContextValue['updateSettings'] = useCallback(
    (patch) => {
      setSettings((prev) => ({ ...prev, ...patch }))
      showToast('Demo settings updated for this session.')
    },
    [showToast]
  )

  const resetDemoData = useCallback(() => {
    setFarmers(INITIAL_DEMO_FARMERS)
    setEquipment(INITIAL_DEMO_EQUIPMENT)
    setBookings(INITIAL_DEMO_BOOKINGS)
    setOperators(INITIAL_DEMO_OPERATORS)
    setJobs(INITIAL_DEMO_JOBS)
    setInvoices(INITIAL_DEMO_INVOICES)
    setPayments(INITIAL_DEMO_PAYMENTS)
    setMaintenance(INITIAL_DEMO_MAINTENANCE)
    setActivities(INITIAL_DEMO_ACTIVITIES)
    setSettings(INITIAL_DEMO_SETTINGS)
    showToast('Demo sample data reset to defaults.')
  }, [showToast])

  return (
    <DemoContext.Provider
      value={{
        farmers,
        equipment,
        bookings,
        operators,
        jobs,
        invoices,
        payments,
        maintenance,
        activities,
        settings,
        toast,
        clearToast,
        showToast,
        addFarmer,
        updateFarmer,
        deleteFarmer,
        addEquipment,
        updateEquipment,
        addBooking,
        updateBookingStatus,
        addOperator,
        addJob,
        updateJobStatus,
        addInvoice,
        recordPayment,
        addMaintenance,
        updateMaintenance,
        updateMaintenanceStatus,
        deleteMaintenance,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </DemoContext.Provider>
  )
}

export function useDemo() {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used within DemoProvider')
  return ctx
}
