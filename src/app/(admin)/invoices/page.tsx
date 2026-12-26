'use client'

import { useEffect, useState } from 'react'
import { Plus, Printer, Download, Receipt } from 'lucide-react'
import { Invoice, Farmer } from '@/types/database'
import { formatINR, formatIndianDate } from '@/lib/utils'
import { openPrintableInvoice, downloadInvoiceFile, type PrintableInvoiceData } from '@/lib/invoice-pdf'
import type { Language } from '@/lib/i18n'
import { PageHeader, StatusBadge, Modal, EmptyState } from '@/components/ui/DataUI'
import { ReceiptPrinter } from '@/components/ui/receipt-printer'

interface InvoiceRow extends Invoice {
  farmer_name?: string | null
  tax_rate?: number | null
  tax_amount?: number | null
  invoice_language?: Language | null
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([])
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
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
    const [iR, fR] = await Promise.all([
      fetch('/api/invoices', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/farmers', { credentials: 'same-origin', cache: 'no-store' }),
    ])
    if (iR.ok) setInvoices((await iR.json()).data || [])
    if (fR.ok) setFarmers((await fR.json()).data || [])
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadData() }, 0)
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

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const res = await fetch('/api/invoices', {
      method: 'POST',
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
    setModalOpen(false)
    setForm((prev) => ({ ...prev, notes: '', additional_charges: '0', discount: '0' }))
    void loadData()
  }

  const activeReceiptInvoice =
    invoices.find((inv) => inv.id === selectedInvoiceId) || invoices[0] || null
  const activeReceiptPrintable = activeReceiptInvoice ? toPrintable(activeReceiptInvoice) : null

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Invoices"
        description="Bilingual (English / हिन्दी) agricultural rental invoices with Print & Save-as-PDF"
        actions={
          <button
            onClick={() => {
              setError(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
          >
            <Plus className="h-4 w-4" />
            Generate Invoice
          </button>
        }
      />

      {invoices.length === 0 ? (
        <EmptyState title="No invoices yet" description="Generate GST-free or taxed invoices for completed jobs." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="p-4">Invoice #</th>
                <th className="p-4">Farmer</th>
                <th className="p-4">Date</th>
                <th className="p-4">Total</th>
                <th className="p-4">Balance</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Print / Export</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => {
                const farmer = farmers.find((f) => f.id === inv.farmer_id)
                const printable = toPrintable(inv)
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
                          title="Open printable English invoice (Save as PDF)"
                        >
                          <Printer className="h-3.5 w-3.5 text-emerald-400" />
                          EN
                        </button>
                        <button
                          type="button"
                          onClick={() => openPrintableInvoice(printable, 'hi')}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10 transition"
                          title="Open printable Hindi invoice (Save as PDF)"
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
      )}

      {activeReceiptInvoice && activeReceiptPrintable && (
        <section
          aria-label="Interactive Receipt Printer"
          className="glass-card rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-8"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Interactive Receipt Printer</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Selected: <span className="font-mono text-emerald-300">{activeReceiptPrintable.invoiceNo}</span> ·{' '}
                {activeReceiptPrintable.farmerName} · Click any row&apos;s{' '}
                <Receipt className="mx-0.5 inline h-3.5 w-3.5 text-emerald-400" /> Receipt button, then print &amp; pull to tear off
              </p>
            </div>
          </div>

          <div className="flex justify-center overflow-x-auto py-2">
            <ReceiptPrinter
              key={activeReceiptInvoice.id}
              store="KrishiFleet OS"
              address={
                activeReceiptPrintable.village
                  ? `${activeReceiptPrintable.village} · ${Number(activeReceiptPrintable.taxRate || 0) > 0 ? `Tax ${activeReceiptPrintable.taxRate}%` : 'GST-Free Receipt'}`
                  : Number(activeReceiptPrintable.taxRate || 0) > 0
                    ? `Dharti Agri Rentals · Tax ${activeReceiptPrintable.taxRate}%`
                    : 'Dharti Agri Rentals · GST-Free Receipt'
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
                  ? [
                      {
                        name: 'Additional Charges',
                        quantity: 1,
                        price: Number(activeReceiptPrintable.additionalCharges),
                      },
                    ]
                  : []),
                ...(Number(activeReceiptPrintable.discount || 0) > 0
                  ? [
                      {
                        name: 'Discount',
                        quantity: 1,
                        price: -Number(activeReceiptPrintable.discount),
                      },
                    ]
                  : []),
              ]}
            />
          </div>
        </section>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Generate Agricultural Invoice">
        <form onSubmit={handleGenerate} className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}
          <select
            required
            value={form.farmer_id}
            onChange={(e) => setForm({ ...form, farmer_id: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#0d1424] px-3 py-2 text-xs text-white"
          >
            <option value="">Select Farmer *</option>
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.full_name}
              </option>
            ))}
          </select>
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
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="Quantity"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="Rate (₹)"
              value={form.unit_rate}
              onChange={(e) => setForm({ ...form, unit_rate: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="1"
              min="0"
              placeholder="Extra (₹)"
              value={form.additional_charges}
              onChange={(e) => setForm({ ...form, additional_charges: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="1"
              min="0"
              placeholder="Discount (₹)"
              value={form.discount}
              onChange={(e) => setForm({ ...form, discount: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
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
          <input
            type="text"
            placeholder="Service note / description"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition">
            Generate Invoice
          </button>
        </form>
      </Modal>
    </div>
  )
}
