import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

export interface ServerInvoicePdfInput {
  invoiceNumber: string
  invoiceDate: string
  dueDate?: string | null
  status: string
  farmerName: string
  farmerMobile?: string | null
  villageName?: string | null
  district?: string | null
  equipmentName?: string | null
  serviceSummary: string
  quantity: number
  unitLabel: string
  unitRate: number
  subtotal: number
  additionalCharges: number
  discount: number
  taxRate: number
  taxAmount: number
  totalAmount: number
  paidAmount: number
  balanceAmount: number
  businessName?: string
  businessPhone?: string | null
  businessAddress?: string | null
}

/**
 * pdf-lib StandardFonts use WinAnsi encoding (ASCII/Latin-1).
 * Replace ₹ with "Rs." and strip non-WinAnsi chars so PDF generation never throws.
 */
function safeText(input: string | number | null | undefined): string {
  return String(input ?? '')
    .replace(/₹/g, 'Rs. ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .trim()
}

function money(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0
  return `Rs. ${safe.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export async function generateInvoicePdfBytes(data: ServerInvoicePdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Invoice ${safeText(data.invoiceNumber)} - KrishiFleet OS`)
  doc.setAuthor('KrishiFleet OS')
  doc.setCreator('KrishiFleet OS Server PDF Engine (pdf-lib)')

  // A4 dimensions in points
  const page = doc.addPage([595.28, 841.89])
  const { width, height } = page.getSize()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)

  const forest = rgb(0.024, 0.306, 0.231)
  const dark = rgb(0.11, 0.1, 0.09)
  const muted = rgb(0.38, 0.36, 0.34)
  const line = rgb(0.88, 0.87, 0.85)
  const soft = rgb(0.96, 0.97, 0.96)
  const dueRed = rgb(0.72, 0.11, 0.11)

  const margin = 48
  const rightX = width - margin

  // Top Header Band
  page.drawRectangle({ x: 0, y: height - 108, width, height: 108, color: forest })
  page.drawText(safeText(data.businessName || 'KrishiFleet OS'), {
    x: margin,
    y: height - 50,
    size: 22,
    font: bold,
    color: rgb(1, 1, 1),
  })
  page.drawText(
    safeText(data.businessAddress || 'Dharti Agri Rentals - Agricultural Equipment Rental'),
    { x: margin, y: height - 70, size: 10, font, color: rgb(0.82, 0.93, 0.87) }
  )
  if (data.businessPhone) {
    page.drawText(`Phone: ${safeText(data.businessPhone)}`, {
      x: margin,
      y: height - 85,
      size: 9.5,
      font,
      color: rgb(0.82, 0.93, 0.87),
    })
  }

  const invLabel = `INVOICE ${safeText(data.invoiceNumber)}`
  const invLabelW = bold.widthOfTextAtSize(invLabel, 14)
  page.drawText(invLabel, {
    x: rightX - invLabelW,
    y: height - 50,
    size: 14,
    font: bold,
    color: rgb(1, 1, 1),
  })
  const statusText = `Status: ${safeText(data.status).toUpperCase()}`
  const statusW = font.widthOfTextAtSize(statusText, 10)
  page.drawText(statusText, {
    x: rightX - statusW,
    y: height - 68,
    size: 10,
    font,
    color: rgb(0.82, 0.93, 0.87),
  })

  // Metadata & Farmer Boxes
  let y = height - 138
  page.drawRectangle({ x: margin, y: y - 76, width: 242, height: 76, color: soft, borderColor: line, borderWidth: 1 })
  page.drawText('BILLED TO (FARMER)', { x: margin + 12, y: y - 18, size: 8.5, font: bold, color: muted })
  page.drawText(safeText(data.farmerName) || 'Farmer', { x: margin + 12, y: y - 36, size: 12, font: bold, color: dark })
  const loc = [data.villageName, data.district].filter(Boolean).join(', ')
  if (loc) page.drawText(safeText(loc), { x: margin + 12, y: y - 52, size: 9.5, font, color: muted })
  if (data.farmerMobile) {
    page.drawText(`Mobile: ${safeText(data.farmerMobile)}`, { x: margin + 12, y: y - 66, size: 9.5, font, color: muted })
  }

  const box2X = width - margin - 242
  page.drawRectangle({ x: box2X, y: y - 76, width: 242, height: 76, color: soft, borderColor: line, borderWidth: 1 })
  page.drawText('INVOICE DETAILS', { x: box2X + 12, y: y - 18, size: 8.5, font: bold, color: muted })
  page.drawText(`Issue Date: ${safeText(data.invoiceDate)}`, { x: box2X + 12, y: y - 36, size: 9.5, font, color: dark })
  if (data.dueDate) {
    page.drawText(`Due Date: ${safeText(data.dueDate)}`, { x: box2X + 12, y: y - 51, size: 9.5, font, color: dark })
  }
  page.drawText(
    data.taxRate > 0 ? `Tax Applied: ${data.taxRate}%` : 'Tax: GST-Free Agricultural Service',
    { x: box2X + 12, y: y - 66, size: 9.5, font: bold, color: forest }
  )

  // Table Header
  y -= 114
  page.drawRectangle({ x: margin, y: y - 26, width: width - margin * 2, height: 26, color: forest })
  page.drawText('SERVICE DESCRIPTION', { x: margin + 12, y: y - 17, size: 9, font: bold, color: rgb(1, 1, 1) })
  page.drawText('QTY', { x: margin + 275, y: y - 17, size: 9, font: bold, color: rgb(1, 1, 1) })
  page.drawText('RATE', { x: margin + 335, y: y - 17, size: 9, font: bold, color: rgb(1, 1, 1) })
  const amtH = 'AMOUNT'
  page.drawText(amtH, {
    x: rightX - 12 - bold.widthOfTextAtSize(amtH, 9),
    y: y - 17,
    size: 9,
    font: bold,
    color: rgb(1, 1, 1),
  })

  // Table Row
  y -= 26
  const desc = [data.equipmentName, data.serviceSummary].filter(Boolean).join(' - ')
  const descSafe = safeText(desc).slice(0, 58) || 'Agricultural equipment rental'
  page.drawText(descSafe, { x: margin + 12, y: y - 22, size: 10, font, color: dark })
  page.drawText(safeText(`${data.quantity} ${data.unitLabel}`), { x: margin + 275, y: y - 22, size: 9.5, font, color: dark })
  page.drawText(money(data.unitRate), { x: margin + 335, y: y - 22, size: 9.5, font, color: dark })
  const subText = money(data.subtotal)
  page.drawText(subText, {
    x: rightX - 12 - bold.widthOfTextAtSize(subText, 10),
    y: y - 22,
    size: 10,
    font: bold,
    color: dark,
  })
  y -= 36
  page.drawLine({ start: { x: margin, y }, end: { x: rightX, y }, thickness: 1, color: line })

  // Totals Block
  const labelX = width - margin - 245
  const drawTotalRow = (label: string, val: string, isBold = false, color = dark) => {
    y -= 22
    page.drawText(label, { x: labelX, y, size: isBold ? 11 : 10, font: isBold ? bold : font, color })
    const w = (isBold ? bold : font).widthOfTextAtSize(val, isBold ? 11 : 10)
    page.drawText(val, { x: rightX - w, y, size: isBold ? 11 : 10, font: isBold ? bold : font, color })
  }

  y -= 10
  drawTotalRow('Subtotal', money(data.subtotal))
  if (data.additionalCharges > 0) drawTotalRow('Additional Charges', money(data.additionalCharges))
  if (data.discount > 0) drawTotalRow('Discount', `- ${money(data.discount)}`)
  drawTotalRow(data.taxRate > 0 ? `Tax (${data.taxRate}%)` : 'GST (0% Exempt)', money(data.taxAmount))
  y -= 8
  page.drawLine({ start: { x: labelX, y }, end: { x: rightX, y }, thickness: 1.5, color: forest })
  drawTotalRow('GRAND TOTAL', money(data.totalAmount), true, forest)
  drawTotalRow('Paid Amount', money(data.paidAmount), false, muted)
  drawTotalRow('BALANCE DUE', money(data.balanceAmount), true, data.balanceAmount > 0 ? dueRed : forest)

  // Footer
  page.drawLine({ start: { x: margin, y: 74 }, end: { x: rightX, y: 74 }, thickness: 0.75, color: line })
  page.drawText('Thank you for choosing KrishiFleet OS (Dharti Agri Rentals).', {
    x: margin,
    y: 54,
    size: 9.5,
    font: bold,
    color: dark,
  })
  page.drawText('Note: For Hindi Devanagari script printouts, use the "Hindi" print button on /invoices.', {
    x: margin,
    y: 40,
    size: 8.5,
    font,
    color: muted,
  })

  return doc.save()
}
