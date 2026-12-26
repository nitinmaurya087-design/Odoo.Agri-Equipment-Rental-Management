import { formatLocaleCurrency, formatLocaleDate, translate, type Language } from './i18n'

export interface PrintableInvoiceData {
  invoiceNo: string
  bookingNo?: string
  farmerName: string
  farmerPhone?: string
  village?: string
  equipmentName?: string
  serviceSummary: string
  quantity?: number
  unitLabel?: string
  rate?: number
  issuedDate: string
  dueDate: string
  subtotal: number
  discount: number
  additionalCharges?: number
  taxRate?: number
  taxAmount?: number
  total: number
  paidAmount: number
  status: string
  businessName?: string
  businessPhone?: string
  businessAddress?: string
  paymentInstructions?: string
}

function esc(value: string | number | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Generates a self-contained, Devanagari-safe printable HTML invoice document.
 * Renders crisp English & Hindi vector fonts via Noto Sans Devanagari for Save-as-PDF printing.
 */
export function buildInvoiceHtml(data: PrintableInvoiceData, lang: Language): string {
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key)
  const money = (amt: number) => formatLocaleCurrency(amt, lang)
  const fmtDate = (d: string) => formatLocaleDate(d, lang)
  const balance = Math.max(0, data.total - data.paidAmount)
  const taxAmt = data.taxAmount ?? 0
  const extra = data.additionalCharges ?? 0

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <title>${esc(data.invoiceNo)} — KrishiFleet OS</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; padding: 32px; background: #f5f5f4; color: #1c1917;
      font-family: 'Noto Sans Devanagari', system-ui, -apple-system, sans-serif;
    }
    .sheet {
      max-width: 780px; margin: 0 auto; background: #fff; border-radius: 16px;
      padding: 40px; box-shadow: 0 12px 32px rgba(0,0,0,0.08); border: 1px solid #e7e5e4;
    }
    .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #065f46; padding-bottom: 20px; }
    .brand { font-size: 22px; font-weight: 700; color: #064e3b; }
    .sub { font-size: 12px; color: #57534e; margin-top: 4px; }
    .badge { display: inline-block; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 24px 0; font-size: 13px; }
    .box { background: #fafaf9; border: 1px solid #e7e5e4; border-radius: 12px; padding: 14px 16px; }
    .box h4 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #78716c; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
    th { background: #064e3b; color: #fff; text-align: left; padding: 10px 12px; font-weight: 600; }
    td { padding: 12px; border-bottom: 1px solid #e7e5e4; }
    .right { text-align: right; }
    .totals { margin-top: 20px; margin-left: auto; width: 320px; font-size: 13px; }
    .totals .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #d6d3d1; }
    .totals .grand { font-size: 16px; font-weight: 700; color: #064e3b; border-bottom: 2px solid #064e3b; padding: 10px 0; }
    .totals .due { font-size: 14px; font-weight: 700; color: #b91c1c; padding: 8px 0; }
    .foot { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e7e5e4; display: flex; justify-content: space-between; font-size: 11px; color: #57534e; }
    .no-print { text-align: center; margin-bottom: 16px; }
    .no-print button { background: #064e3b; color: #fff; border: 0; padding: 10px 20px; border-radius: 10px; font-weight: 600; cursor: pointer; }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { box-shadow: none; border: none; padding: 20px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()">${esc(t('invoice.print'))} / ${esc(t('invoice.downloadPdf'))}</button>
  </div>
  <div class="sheet">
    <div class="head">
      <div>
        <div class="brand">${esc(data.businessName || t('brand.name'))}</div>
        <div class="sub">${esc(t('brand.tagline'))}${data.businessAddress ? ` · ${esc(data.businessAddress)}` : ''}</div>
        ${data.businessPhone ? `<div class="sub">${esc(data.businessPhone)}</div>` : ''}
      </div>
      <div style="text-align:right">
        <div style="font-size:18px;font-weight:700">${esc(t('invoice.number'))}: ${esc(data.invoiceNo)}</div>
        <div class="sub">${esc(t('invoice.issueDate'))}: ${esc(fmtDate(data.issuedDate))} · ${esc(t('invoice.dueDate'))}: ${esc(fmtDate(data.dueDate))}</div>
        <div style="margin-top:8px"><span class="badge">${esc(data.status)}</span></div>
      </div>
    </div>

    <div class="grid">
      <div class="box">
        <h4>${esc(t('common.farmer'))}</h4>
        <div style="font-weight:700">${esc(data.farmerName)}</div>
        ${data.village ? `<div>${esc(t('common.village'))}: ${esc(data.village)}</div>` : ''}
        ${data.farmerPhone ? `<div>${esc(data.farmerPhone)}</div>` : ''}
      </div>
      <div class="box">
        <h4>${esc(t('invoice.bookingRef'))}</h4>
        <div style="font-weight:700">${esc(data.bookingNo || '—')}</div>
        ${data.equipmentName ? `<div>${esc(t('invoice.equipment'))}: ${esc(data.equipmentName)}</div>` : ''}
        <div>${esc(taxAmt > 0 ? `${t('invoice.taxGst')} (${data.taxRate}%)` : t('invoice.gstFree'))}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>${esc(t('invoice.service'))}</th>
          <th class="right">${esc(t('invoice.quantity'))}</th>
          <th class="right">${esc(t('invoice.rate'))}</th>
          <th class="right">${esc(t('common.amount'))}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${esc(data.serviceSummary)}</td>
          <td class="right">${esc(data.quantity ?? 1)}${data.unitLabel ? ` ${esc(data.unitLabel)}` : ''}</td>
          <td class="right">${esc(money(data.rate ?? data.subtotal))}</td>
          <td class="right"><strong>${esc(money(data.subtotal))}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="row"><span>${esc(t('invoice.subtotal'))}</span><strong>${esc(money(data.subtotal))}</strong></div>
      ${extra > 0 ? `<div class="row"><span>${esc(t('invoice.additionalCharges'))}</span><strong>${esc(money(extra))}</strong></div>` : ''}
      ${data.discount > 0 ? `<div class="row"><span>${esc(t('invoice.discount'))}</span><strong>- ${esc(money(data.discount))}</strong></div>` : ''}
      <div class="row"><span>${esc(t('invoice.taxGst'))}</span><strong>${esc(taxAmt > 0 ? money(taxAmt) : money(0))}</strong></div>
      <div class="row grand"><span>${esc(t('invoice.total'))}</span><span>${esc(money(data.total))}</span></div>
      <div class="row"><span>${esc(t('invoice.paidAmount'))}</span><strong>${esc(money(data.paidAmount))}</strong></div>
      <div class="row due"><span>${esc(t('invoice.balance'))}</span><span>${esc(money(balance))}</span></div>
    </div>

    <div class="foot">
      <div>${esc(data.paymentInstructions || t('invoice.paymentInstructions'))}</div>
      <div>${esc(t('brand.name'))} · ${esc(t('brand.tagline'))}</div>
    </div>
  </div>
</body>
</html>`
}

export function openPrintableInvoice(data: PrintableInvoiceData, lang: Language): void {
  const html = buildInvoiceHtml(data, lang)
  const win = window.open('', '_blank', 'width=900,height=720')
  if (!win) return
  win.document.open()
  win.document.write(html)
  win.document.close()
}

export function downloadInvoiceFile(data: PrintableInvoiceData, lang: Language): void {
  const html = buildInvoiceHtml(data, lang)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${data.invoiceNo}-${lang}.html`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
