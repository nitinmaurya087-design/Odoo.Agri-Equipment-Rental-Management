'use client'

import { useState } from 'react'
import { Plus, IndianRupee, Eye, AlertCircle, Printer, Download } from 'lucide-react'
import { useDemo } from '@/components/demo/DemoContext'
import { useLanguage } from '@/components/i18n/LanguageProvider'
import { downloadInvoiceFile, openPrintableInvoice } from '@/lib/invoice-pdf'
import type { DemoInvoice, DemoPayment } from '@/lib/demo-data'
import { formatINR } from '@/lib/utils'
import { PageHeader, StatusBadge, DemoModal, SampleNotice, KpiCard } from '@/components/demo/DemoUI'
import { ReceiptPrinter } from '@/components/ui/receipt-printer'

export default function DemoBillingPage() {
  const { invoices, payments, bookings, recordPayment, addInvoice } = useDemo()
  const { lang, t, formatCurrency } = useLanguage()
  const [invoiceLang, setInvoiceLang] = useState<'en' | 'hi'>(lang)
  const [tab, setTab] = useState<'invoices' | 'payments'>('invoices')
  const [selectedInv, setSelectedInv] = useState<DemoInvoice | null>(null)
  const [printerInvId] = useState<string>(invoices[0]?.id || '')
  const [payTarget, setPayTarget] = useState<DemoInvoice | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState<DemoPayment['method']>('UPI')
  const [payRef, setPayRef] = useState('')
  const [payError, setPayError] = useState<string | null>(null)
  const [newInvOpen, setNewInvOpen] = useState(false)

  const [invForm, setInvForm] = useState({
    bookingNo: bookings[0]?.bookingNo || '',
    serviceSummary: '',
    subtotal: '4000',
    discount: '0',
    dueDate: '2027-01-05',
  })

  const totalBilled = invoices.reduce((s, i) => s + i.total, 0)
  const totalCollected = invoices.reduce((s, i) => s + i.paidAmount, 0)
  const totalOutstanding = Math.max(0, totalBilled - totalCollected)
  const activePrinterInv = invoices.find((i) => i.id === printerInvId) || invoices[0]

  function openPayModal(inv: DemoInvoice) {
    setPayTarget(inv)
    setPayAmount(String(Math.max(0, inv.total - inv.paidAmount)))
    setPayMethod('UPI')
    setPayRef('')
    setPayError(null)
  }

  function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault()
    if (!payTarget) return
    setPayError(null)
    const res = recordPayment(payTarget.id, Number(payAmount), payMethod, payRef.trim())
    if (!res.ok) {
      setPayError(res.error || 'Invalid payment.')
      return
    }
    setPayTarget(null)
  }

  function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault()
    const b = bookings.find((bk) => bk.bookingNo === invForm.bookingNo)
    const subtotal = Math.max(0, Number(invForm.subtotal) || 0)
    const discount = Math.max(0, Number(invForm.discount) || 0)
    const total = Math.max(0, subtotal - discount)
    addInvoice({
      bookingNo: b?.bookingNo || invForm.bookingNo,
      farmerName: b?.farmerName || 'Sample Farmer',
      village: b?.village || 'Rampur Kalan',
      issuedDate: '2026-12-26',
      dueDate: invForm.dueDate,
      serviceSummary: invForm.serviceSummary.trim() || `${b?.equipmentName || 'Agri Rental'} Service`,
      subtotal,
      discount,
      gst: 0,
      total,
      paidAmount: 0,
      status: 'Unpaid',
    })
    setNewInvOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('invoice.title')}
        subtitle={lang === 'hi' ? 'GST-मुक्त कृषि बिल बनाएं, नकद/UPI भुगतान दर्ज करें और PDF डाउनलोड करें।' : 'Generate GST-free agricultural invoices, record Cash/UPI payments, and export English/Hindi PDFs.'}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={t('invoice.language')}
              value={invoiceLang}
              onChange={(e) => setInvoiceLang(e.target.value as 'en' | 'hi')}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700"
            >
              <option value="en">PDF: English</option>
              <option value="hi">PDF: हिंदी</option>
            </select>
            <button
              type="button"
              onClick={() => setNewInvOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              {t('invoice.create')}
            </button>
          </div>
        }
      />

      <SampleNotice />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label={t('invoice.totalBilled')}
          value={formatCurrency(totalBilled)}
          hint={`${invoices.length} ${t('nav.invoices').toLowerCase()}`}
          icon={<IndianRupee className="h-5 w-5" />}
          tone="sky"
        />
        <KpiCard
          label={t('invoice.totalCollected')}
          value={formatCurrency(totalCollected)}
          hint={`${payments.length} ${t('nav.payments').toLowerCase()}`}
          icon={<IndianRupee className="h-5 w-5" />}
          tone="green"
        />
        <KpiCard
          label={t('invoice.pendingDues')}
          value={formatCurrency(totalOutstanding)}
          hint={`${invoices.filter((i) => i.total - i.paidAmount > 0).length} ${t('status.pending').toLowerCase()}`}
          icon={<IndianRupee className="h-5 w-5" />}
          tone={totalOutstanding > 0 ? 'rose' : 'green'}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('invoices')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'invoices'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Invoices ({invoices.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('payments')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'payments'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Payment History ({payments.length})
        </button>
      </div>

      {tab === 'invoices' ? (
        <div className="grid grid-cols-1 gap-6 2xl:grid-cols-12 items-start">
          <div className="2xl:col-span-8 rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Invoice</th>
                    <th className="px-4 py-3">Farmer</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Total (₹)</th>
                    <th className="px-4 py-3">Balance Due</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => {
                    const balance = Math.max(0, inv.total - inv.paidAmount)
                    const isActivePrint = activePrinterInv?.id === inv.id
                    return (
                      <tr
                        key={inv.id}
                        className={`hover:bg-slate-50/70 ${isActivePrint ? 'bg-emerald-50/45' : ''}`}
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{inv.invoiceNo}</p>
                          <p className="text-[11px] text-slate-400">Due {inv.dueDate}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-slate-800">{inv.farmerName}</p>
                          <p className="text-[11px] text-slate-400">{inv.village}</p>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">{inv.serviceSummary}</td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">{formatINR(inv.total)}</td>
                        <td className={`px-4 py-3.5 font-semibold whitespace-nowrap ${balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {formatINR(balance)}
                        </td>
                        <td className="px-4 py-3.5"><StatusBadge status={inv.status} /></td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openPrintableInvoice(inv, invoiceLang)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                              title={t('invoice.print')}
                              aria-label={`${t('invoice.print')} ${inv.invoiceNo}`}
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadInvoiceFile(inv, invoiceLang)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-sky-50 hover:text-sky-700"
                              title={t('invoice.downloadPdf')}
                              aria-label={`${t('invoice.downloadPdf')} ${inv.invoiceNo}`}
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedInv(inv)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                              title="View invoice details"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            {balance > 0 && (
                              <button
                                type="button"
                                onClick={() => openPayModal(inv)}
                                className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                              >
                                {t('invoice.recordPayment')}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {activePrinterInv && (
            <div className="2xl:col-span-4 flex flex-col items-center">
              <p className="mb-3 text-center text-xs font-medium cb-muted">
                Click any row&apos;s <Printer className="inline h-3.5 w-3.5 mx-0.5" /> button, then print &amp; pull to tear off
              </p>
              <ReceiptPrinter
                key={activePrinterInv.id}
                store="Dharti Agri Rentals"
                address={`${activePrinterInv.village} · GST-Free Receipt`}
                date={activePrinterInv.issuedDate}
                orderNumber={activePrinterInv.invoiceNo}
                table={activePrinterInv.farmerName.replace(' (Sample)', '')}
                message={`Status: ${activePrinterInv.status} · Thank you!`}
                taxRate={0}
                tips={[]}
                currency="INR"
                autoPrint={false}
                items={[
                  {
                    name: activePrinterInv.serviceSummary,
                    quantity: 1,
                    price: activePrinterInv.total,
                  },
                ]}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Receipt</th>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Farmer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{p.receiptNo}</td>
                    <td className="px-4 py-3.5 text-slate-700">{p.invoiceNo}</td>
                    <td className="px-4 py-3.5 text-slate-800">{p.farmerName}</td>
                    <td className="px-4 py-3.5 text-slate-600">{p.date}</td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {p.method}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500">{p.reference}</td>
                    <td className="px-5 py-3.5 text-right font-semibold text-emerald-700">{formatINR(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice Details Modal */}
      <DemoModal
        open={Boolean(selectedInv)}
        title={`Invoice ${selectedInv?.invoiceNo || ''}`}
        subtitle="Sample GST-Free Agricultural Rental Invoice"
        onClose={() => setSelectedInv(null)}
      >
        {selectedInv && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <p className="font-semibold text-slate-900">{selectedInv.farmerName}</p>
                <p className="text-slate-500">{selectedInv.village}</p>
                <p className="text-slate-400">Booking: {selectedInv.bookingNo}</p>
              </div>
              <StatusBadge status={selectedInv.status} />
            </div>
            <div className="rounded-xl bg-slate-50 p-4 space-y-2">
              <p className="font-medium text-slate-800">{selectedInv.serviceSummary}</p>
              <div className="flex justify-between text-slate-600 pt-2 border-t border-slate-200">
                <span>Subtotal</span>
                <span>{formatINR(selectedInv.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span>−{formatINR(selectedInv.discount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST (Agri Exempt)</span>
                <span>₹0.00</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 text-sm pt-2 border-t border-slate-200">
                <span>Total</span>
                <span>{formatINR(selectedInv.total)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Paid</span>
                <span>{formatINR(selectedInv.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-rose-600 font-semibold">
                <span>Balance Due</span>
                <span>{formatINR(Math.max(0, selectedInv.total - selectedInv.paidAmount))}</span>
              </div>
            </div>
          </div>
        )}
      </DemoModal>

      {/* Record Payment Modal */}
      <DemoModal
        open={Boolean(payTarget)}
        title={`Record Payment — ${payTarget?.invoiceNo || ''}`}
        subtitle={`Remaining due: ${formatINR(payTarget ? Math.max(0, payTarget.total - payTarget.paidAmount) : 0)}`}
        onClose={() => setPayTarget(null)}
      >
        <form onSubmit={handleRecordPayment} className="space-y-3.5">
          {payError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{payError}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹) *</label>
            <input
              type="number"
              required
              min="1"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as DemoPayment['method'])}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reference / Note</label>
              <input
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="e.g. UPI Ref #"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600">Cancel</button>
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">Save Demo Payment</button>
          </div>
        </form>
      </DemoModal>

      {/* Create Invoice Modal */}
      <DemoModal open={newInvOpen} title="Create GST-Free Invoice (Demo)" onClose={() => setNewInvOpen(false)}>
        <form onSubmit={handleCreateInvoice} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Booking Reference *</label>
            <select
              value={invForm.bookingNo}
              onChange={(e) => setInvForm({ ...invForm, bookingNo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            >
              {bookings.map((b) => (
                <option key={b.id} value={b.bookingNo}>{b.bookingNo} — {b.farmerName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Service Description *</label>
            <input
              required
              value={invForm.serviceSummary}
              onChange={(e) => setInvForm({ ...invForm, serviceSummary: e.target.value })}
              placeholder="e.g. Tractor Rotavation (4 hrs @ ₹1,000/hr)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subtotal (₹)</label>
              <input
                type="number"
                required
                min="1"
                value={invForm.subtotal}
                onChange={(e) => setInvForm({ ...invForm, subtotal: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Discount (₹)</label>
              <input
                type="number"
                min="0"
                value={invForm.discount}
                onChange={(e) => setInvForm({ ...invForm, discount: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                value={invForm.dueDate}
                onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewInvOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600">Cancel</button>
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">Generate Invoice</button>
          </div>
        </form>
      </DemoModal>
    </div>
  )
}
