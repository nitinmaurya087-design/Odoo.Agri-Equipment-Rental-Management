'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Printer, Download, Receipt, Search, IndianRupee, UserPlus } from 'lucide-react'
import { Invoice, Farmer, Village } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { openPrintableInvoice, downloadInvoiceFile, type PrintableInvoiceData } from '@/lib/invoice-pdf'
import type { Language } from '@/lib/i18n'
import { FARMER_CATEGORIES, extractFarmerCategory } from '@/lib/farmer-categories'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'
import { ReceiptPrinter } from '@/components/ui/receipt-printer'
import { QuickAddFarmerModal } from '@/components/crm/QuickAddFarmerModal'

interface InvoiceRow extends Invoice {
  farmer_name?: string | null
  tax_rate?: number | null
  tax_amount?: number | null
  invoice_language?: Language | null
}

interface PaymentRow {
  id: string
  payment_code: string
  farmer_id: string
  farmer_name?: string | null
  invoice_id: string
  invoice_number?: string | null
  amount: number
  payment_method: string
  payment_date?: string
  created_at?: string
  reference_number?: string | null
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([])
  const [payments, setPayments] = useState<PaymentRow[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [villages, setVillages] = useState<Village[]>([])
  const [tab, setTab] = useState<'invoices' | 'payments'>('invoices')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null)
  const [todayLabel, setTodayLabel] = useState('Draft')
  const [modalOpen, setModalOpen] = useState(false)
  const [quickFarmerOpen, setQuickFarmerOpen] = useState(false)
  const [payTarget, setPayTarget] = useState<InvoiceRow | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState<'cash' | 'upi' | 'bank_transfer' | 'card' | 'cheque'>('upi')
  const [payRef, setPayRef] = useState('')
  const [payError, setPayError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    farmer_id: '',
    billing_mode: 'hourly' as 'hourly' | 'area' | 'flat',
    quantity: '1',
    unit_label: 'hours',
    unit_rate: '1000',
    additional_charges: '0',
    discount: '0',
    tax_rate: '0',
    invoice_language: 'en' as Language,
    notes: '',
  })

  async function loadData() {
    const [iR, fR, pR, vR] = await Promise.all([
      fetch('/api/invoices', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/farmers', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/payments', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/villages', { credentials: 'same-origin', cache: 'no-store' }),
    ])
    if (iR.ok) setInvoices((await iR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
    if (pR.ok) setPayments((await pR.json()).data || [])
    if (vR.ok) setVillages((await vR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => {
      setTodayLabel(new Date().toLocaleDateString('en-IN'))
      void loadData()
    }, 0)
    return () => clearTimeout(t)
  }, [])

  function toPrintable(inv: InvoiceRow): PrintableInvoiceData {
    const farmer = farmers.find((f) => f.id === inv.farmer_id)
    const total = Number(inv.total_amount || 0)
    const balance = Number(inv.balance_amount || 0)
    return {
      invoiceNo: inv.invoice_number,
      farmerName: farmer?.full_name || inv.farmer_name || 'Farmer',
      farmerPhone: farmer?.mobile || undefined,
      village: farmer?.district || undefined,
      serviceSummary: inv.notes || `${inv.billing_mode} agricultural equipment rental`,
      quantity: Number(inv.quantity || 1),
      unitLabel: inv.unit_label || 'units',
      rate: Number(inv.unit_rate || 0),
      issuedDate: inv.invoice_date,
      dueDate: inv.due_date || inv.invoice_date,
      subtotal: Number(inv.subtotal || total),
      discount: Number(inv.discount || 0),
      additionalCharges: Number(inv.additional_charges || 0),
      taxRate: Number(inv.tax_rate || 0),
      taxAmount: Number(inv.tax_amount || 0),
      total,
      paidAmount: Math.max(0, total - balance),
      status: inv.status,
    }
  }

  const totalBilled = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0)
  const totalCollected = invoices.reduce(
    (s, i) => s + Math.max(0, Number(i.total_amount || 0) - Number(i.balance_amount || 0)),
    0
  )
  const totalOutstanding = invoices.reduce((s, i) => s + Math.max(0, Number(i.balance_amount || 0)), 0)

  const filteredFarmers = useMemo(() => {
    if (categoryFilter === 'All') return farmers
    return farmers.filter((f) => extractFarmerCategory(f.notes) === categoryFilter)
  }, [farmers, categoryFilter])

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices.filter((inv) => {
      const farmer = farmers.find((f) => f.id === inv.farmer_id)
      const name = (farmer?.full_name || inv.farmer_name || '').toLowerCase()
      const okStatus = statusFilter === 'All' || inv.status === statusFilter
      const okQuery =
        !q ||
        inv.invoice_number.toLowerCase().includes(q) ||
        name.includes(q) ||
        (inv.notes || '').toLowerCase().includes(q)
      return okStatus && okQuery
    })
  }, [invoices, farmers, search, statusFilter])

  const draftSubtotal = Math.max(0, Number(form.quantity || 0) * Number(form.unit_rate || 0))
  const draftExtra = Math.max(0, Number(form.additional_charges || 0))
  const draftDiscount = Math.max(0, Number(form.discount || 0))
  const draftTaxable = Math.max(0, draftSubtotal + draftExtra - draftDiscount)
  const draftTaxRate = Math.max(0, Number(form.tax_rate || 0))
  const draftTaxAmount = (draftTaxable * draftTaxRate) / 100
  const draftTotal = draftTaxable + draftTaxAmount

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!form.farmer_id) {
      setError('Please select a farmer or click "+ Add Farmer" to register one first.')
      return
    }
    const res = await fetch('/api/invoices', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        quantity: Number(form.quantity),
        unit_rate: Number(form.unit_rate),
        additional_charges: Number(form.additional_charges || 0),
        discount: Number(form.discount || 0),
        tax_rate: Number(form.tax_rate || 0),
      }),
    })
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      setError(body?.error || 'Could not generate invoice.')
      return
    }
    const created = (await res.json().catch(() => null)) as { data?: InvoiceRow } | null
    if (created?.data) {
      const createdRow = created.data
      setInvoices((prev) => [createdRow, ...prev.filter((row) => row.id !== createdRow.id)])
      setSelectedInvoiceId(createdRow.id)
    }
    setModalOpen(false)
    setForm((prev) => ({ ...prev, notes: '', additional_charges: '0', discount: '0' }))
    void loadData()
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault()
    if (!payTarget) return
    setPayError(null)
    const res = await fetch('/api/payments', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmer_id: payTarget.farmer_id,
        invoice_id: payTarget.id,
        amount: Number(payAmount),
        payment_method: payMethod,
        reference_number: payRef.trim() || null,
      }),
    })
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      setPayError(body?.error || 'Could not record payment.')
      return
    }
    setPayTarget(null)
    setPayRef('')
    void loadData()
  }

  const activeReceiptInvoice =
    invoices.find((inv) => inv.id === selectedInvoiceId) || invoices[0] || null
  const activeReceiptPrintable = activeReceiptInvoice ? toPrintable(activeReceiptInvoice) : null
  const draftFarmer = farmers.find((f) => f.id === form.farmer_id)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Invoices"
        description="Bilingual (English / हिन्दी) agricultural rental invoices, payment ledger, and live Receipt Printer counter"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQuickFarmerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition"
            >
              <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
              Add Farmer
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null)
                setModalOpen(true)
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              <Plus className="h-4 w-4" />
              Generate Invoice
            </button>
          </div>
        }
      />

      {/* KPI Strip matching /demo/billing */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Billed</span>
            <IndianRupee className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-white">{formatINR(totalBilled)}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">{invoices.length} invoices</p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Collected</span>
            <IndianRupee className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-emerald-300">{formatINR(totalCollected)}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">{payments.length} payments recorded</p>
        </div>
        <div className="glass-card rounded-2xl border border-white/10 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Pending Dues</span>
            <IndianRupee className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-amber-300">{formatINR(totalOutstanding)}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {invoices.filter((i) => Number(i.balance_amount || 0) > 0).length} awaiting payment
          </p>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('invoices')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === 'invoices'
                ? 'bg-emerald-500 text-slate-950'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            Invoices ({invoices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('payments')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === 'payments'
                ? 'bg-emerald-500 text-slate-950'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            Payment History ({payments.length})
          </button>
        </div>

        {tab === 'invoices' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice # or farmer..."
                className="rounded-xl border border-white/10 bg-white/5 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-1.5 text-xs text-white"
            >
              <option value="All">All Statuses</option>
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
            </select>
          </div>
        )}
      </div>

      {tab === 'invoices' ? (
        filteredInvoices.length === 0 ? (
          <EmptyState
            title="No invoices found"
            description="Click 'Generate Invoice' to create your first GST-free or taxed bill. You can also add a farmer right inside the modal."
          />
        ) : (
          <div className="glass-card rounded-2xl overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="p-4">Invoice #</th>
                  <th className="p-4">Farmer</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Balance</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions / Export</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((inv) => {
                  const farmer = farmers.find((f) => f.id === inv.farmer_id)
                  const printable = toPrintable(inv)
                  const bal = Number(inv.balance_amount || 0)
                  return (
                    <tr key={inv.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                      <td className="p-4 font-mono text-emerald-300">{inv.invoice_number}</td>
                      <td className="p-4 text-slate-200">{farmer?.full_name || inv.farmer_name || '—'}</td>
                      <td className="p-4 text-slate-400">{formatIndianDate(inv.invoice_date)}</td>
                      <td className="p-4 text-white">{formatINR(inv.total_amount)}</td>
                      <td className="p-4 text-amber-300">{formatINR(inv.balance_amount)}</td>
                      <td className="p-4">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {bal > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayTarget(inv)
                                setPayAmount(String(bal))
                                setPayError(null)
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 transition"
                            >
                              Pay
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedInvoiceId(inv.id)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                              activeReceiptInvoice?.id === inv.id
                                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                            }`}
                            title="Show in interactive Receipt Printer below"
                          >
                            <Receipt className="h-3.5 w-3.5 text-emerald-400" />
                            Receipt
                          </button>
                          <button
                            type="button"
                            onClick={() => openPrintableInvoice(printable, 'en')}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10 transition"
                            title="Open printable English invoice"
                          >
                            <Printer className="h-3.5 w-3.5 text-emerald-400" />
                            EN
                          </button>
                          <button
                            type="button"
                            onClick={() => openPrintableInvoice(printable, 'hi')}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10 transition"
                            title="Open printable Hindi invoice"
                          >
                            <Printer className="h-3.5 w-3.5 text-amber-400" />
                            हिंदी
                          </button>
                          <a
                            href={`/api/invoices/${inv.id}/pdf`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                            title="Download server-generated binary PDF invoice"
                          >
                            <Download className="h-3.5 w-3.5" />
                            PDF
                          </a>
                          <button
                            type="button"
                            onClick={() => downloadInvoiceFile(printable, inv.invoice_language || 'en')}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 transition"
                            title="Download printable HTML invoice"
                            aria-label={`Download ${inv.invoice_number} HTML`}
                          >
                            HTML
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      ) : payments.length === 0 ? (
        <EmptyState title="No payments recorded yet" description="Click 'Pay' on any unpaid invoice to record a Cash or UPI payment." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4">Payment #</th>
                <th className="p-4">Invoice</th>
                <th className="p-4">Farmer</th>
                <th className="p-4">Method</th>
                <th className="p-4">Reference</th>
                <th className="p-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-mono text-emerald-300">{p.payment_code}</td>
                  <td className="p-4 text-slate-300">{p.invoice_number || '—'}</td>
                  <td className="p-4 text-white">{p.farmer_name || farmers.find((f) => f.id === p.farmer_id)?.full_name || '—'}</td>
                  <td className="p-4 uppercase text-slate-300">{p.payment_method}</td>
                  <td className="p-4 text-slate-400">{p.reference_number || '—'}</td>
                  <td className="p-4 text-right font-semibold text-emerald-300">{formatINR(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ALWAYS-VISIBLE Interactive Receipt Printer Counter */}
      <section
        aria-label="Interactive Receipt Printer"
        className="glass-card rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-8"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Receipt className="h-4 w-4 text-emerald-400" />
              Interactive Receipt Printer Counter / रसीद प्रिंटर काउंटर
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {activeReceiptPrintable ? (
                <>
                  Selected: <span className="font-mono text-emerald-300">{activeReceiptPrintable.invoiceNo}</span> ·{' '}
                  {activeReceiptPrintable.farmerName} · Click any row&apos;s Receipt button, then print &amp; pull to tear off
                </>
              ) : (
                <>
                  Live Draft Preview — Generate your first invoice above to print a saved receipt from PostgreSQL.
                </>
              )}
            </p>
          </div>
          {!activeReceiptPrintable && (
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
              Draft Preview
            </span>
          )}
        </div>

        <div className="flex justify-center overflow-x-auto py-2">
          {activeReceiptInvoice && activeReceiptPrintable ? (
            <ReceiptPrinter
              key={activeReceiptInvoice.id}
              store="KrishiFleet OS"
              address={
                activeReceiptPrintable.village
                  ? `${activeReceiptPrintable.village} · ${Number(activeReceiptPrintable.taxRate || 0) > 0 ? `Tax ${activeReceiptPrintable.taxRate}%` : 'GST-Free Receipt'}`
                  : Number(activeReceiptPrintable.taxRate || 0) > 0
                    ? `KrishiFleet OS · Tax ${activeReceiptPrintable.taxRate}%`
                    : 'KrishiFleet OS · GST-Free Receipt'
              }
              date={formatIndianDate(activeReceiptInvoice.invoice_date)}
              orderNumber={activeReceiptPrintable.invoiceNo}
              table={activeReceiptPrintable.farmerName}
              message={`Paid: ${formatINR(activeReceiptPrintable.paidAmount)} · Balance: ${formatINR(activeReceiptInvoice.balance_amount)} · Status: ${activeReceiptInvoice.status}`}
              taxRate={Number(activeReceiptPrintable.taxRate || 0) / 100}
              tips={[]}
              currency="INR"
              autoPrint={false}
              items={[
                {
                  name: activeReceiptPrintable.serviceSummary,
                  quantity: Math.max(1, Number(activeReceiptPrintable.quantity || 1)),
                  price:
                    Number(activeReceiptPrintable.rate || 0) > 0
                      ? Number(activeReceiptPrintable.rate)
                      : activeReceiptPrintable.total,
                },
                ...(Number(activeReceiptPrintable.additionalCharges || 0) > 0
                  ? [{ name: 'Additional Charges', quantity: 1, price: Number(activeReceiptPrintable.additionalCharges) }]
                  : []),
                ...(Number(activeReceiptPrintable.discount || 0) > 0
                  ? [{ name: 'Discount', quantity: 1, price: -Number(activeReceiptPrintable.discount) }]
                  : []),
              ]}
            />
          ) : (
            <ReceiptPrinter
              key="draft-preview"
              store="KrishiFleet OS"
              address="KrishiFleet OS · GST-Free Preview"
              date={todayLabel}
              orderNumber="DRAFT-001"
              table={draftFarmer?.full_name || 'Select Farmer'}
              message="Draft Preview · Save an invoice above to issue an official receipt"
              taxRate={draftTaxRate / 100}
              tips={[]}
              currency="INR"
              autoPrint={false}
              items={[
                {
                  name: form.notes.trim() || `${form.billing_mode} Agricultural Rental`,
                  quantity: Math.max(1, Number(form.quantity || 1)),
                  price: Math.max(0, Number(form.unit_rate || 1000)),
                },
                ...(draftExtra > 0 ? [{ name: 'Additional Charges', quantity: 1, price: draftExtra }] : []),
                ...(draftDiscount > 0 ? [{ name: 'Discount', quantity: 1, price: -draftDiscount }] : []),
              ]}
            />
          )}
        </div>
      </section>

      {/* Generate Invoice Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Generate Agricultural Invoice">
        <form onSubmit={handleGenerate} className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Filter by Farmer Category / किसान श्रेणी
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setForm((prev) => ({ ...prev, farmer_id: '' }))
              }}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="All">All Categories / सभी श्रेणियाँ ({farmers.length})</option>
              {FARMER_CATEGORIES.map((cat) => {
                const count = farmers.filter((f) => extractFarmerCategory(f.notes) === cat.value).length
                return (
                  <option key={cat.value} value={cat.value}>
                    {cat.labelEn} ({cat.labelHi}) — {count}
                  </option>
                )
              })}
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] text-slate-400">Select Farmer / किसान चुनें *</label>
              <button
                type="button"
                onClick={() => setQuickFarmerOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <UserPlus className="h-3 w-3" />+ Add Farmer
              </button>
            </div>
            <select
              required
              value={form.farmer_id}
              onChange={(e) => setForm({ ...form, farmer_id: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="">
                {filteredFarmers.length === 0
                  ? 'No farmers found — click "+ Add Farmer" above'
                  : 'Select Farmer *'}
              </option>
              {filteredFarmers.map((f) => {
                const cat = extractFarmerCategory(f.notes)
                return (
                  <option key={f.id} value={f.id}>
                    {f.full_name} · {f.mobile} [{cat}]
                  </option>
                )
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={form.billing_mode}
              onChange={(e) => setForm({ ...form, billing_mode: e.target.value as 'hourly' | 'area' | 'flat' })}
              className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="hourly">Hourly</option>
              <option value="area">Per Acre / Area</option>
              <option value="flat">Flat</option>
            </select>
            <select
              value={form.invoice_language}
              onChange={(e) => setForm({ ...form, invoice_language: e.target.value as Language })}
              className="rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
            >
              <option value="en">English Invoice</option>
              <option value="hi">हिन्दी इनवॉइस (Hindi)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="inv-qty" className="mb-1 block text-[11px] text-slate-400">Quantity</label>
              <input
                id="inv-qty"
                type="number"
                step="0.1"
                min="0"
                placeholder="Quantity"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="inv-rate" className="mb-1 block text-[11px] text-slate-400">Rate (₹)</label>
              <input
                id="inv-rate"
                type="number"
                step="0.1"
                min="0"
                placeholder="Rate (₹)"
                value={form.unit_rate}
                onChange={(e) => setForm({ ...form, unit_rate: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="inv-extra" className="mb-1 block text-[11px] text-slate-400">Extra (₹)</label>
              <input
                id="inv-extra"
                type="number"
                step="1"
                min="0"
                placeholder="Extra (₹)"
                value={form.additional_charges}
                onChange={(e) => setForm({ ...form, additional_charges: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="inv-disc" className="mb-1 block text-[11px] text-slate-400">Discount (₹)</label>
              <input
                id="inv-disc"
                type="number"
                step="1"
                min="0"
                placeholder="Discount (₹)"
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="inv-tax" className="mb-1 block text-[11px] text-slate-400">Tax %</label>
              <input
                id="inv-tax"
                type="number"
                step="0.5"
                min="0"
                max="28"
                placeholder="Tax %"
                value={form.tax_rate}
                onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
          <input
            type="text"
            placeholder="Service note / description"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-center justify-between">
            <span>Estimated Total ({draftTaxRate > 0 ? `incl. ${draftTaxRate}% tax` : 'GST-Free'})</span>
            <strong className="text-sm text-white">{formatINR(draftTotal)}</strong>
          </div>

          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition">
            Generate Invoice
          </button>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal open={!!payTarget} onClose={() => setPayTarget(null)} title={`Record Payment — ${payTarget?.invoice_number || ''}`}>
        <form onSubmit={handleRecordPayment} className="space-y-3">
          {payError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
              {payError}
            </div>
          )}
          <input
            type="number"
            required
            min="1"
            step="0.01"
            placeholder="Amount (₹)"
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <select
            value={payMethod}
            onChange={(e) => setPayMethod(e.target.value as 'cash' | 'upi' | 'bank_transfer' | 'card' | 'cheque')}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="upi">UPI</option>
            <option value="cash">Cash</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="card">Card</option>
            <option value="cheque">Cheque</option>
          </select>
          <input
            type="text"
            placeholder="Reference / UTR (optional)"
            value={payRef}
            onChange={(e) => setPayRef(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950">
            Save Payment
          </button>
        </form>
      </Modal>

      {/* Inline Quick Add Farmer Modal */}
      <QuickAddFarmerModal
        open={quickFarmerOpen}
        onClose={() => setQuickFarmerOpen(false)}
        villages={villages}
        onCreated={(newFarmer) => {
          setFarmers((prev) => [newFarmer, ...prev])
          setCategoryFilter('All')
          setForm((prev) => ({ ...prev, farmer_id: newFarmer.id }))
        }}
      />
    </div>
  )
}
