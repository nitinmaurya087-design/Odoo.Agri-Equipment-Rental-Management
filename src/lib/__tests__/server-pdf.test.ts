import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { generateInvoicePdfBytes } from '../server-pdf'

describe('Server-side binary PDF invoice generator', () => {
  it('generates a valid A4 %PDF- binary document with accurate metadata', async () => {
    const bytes = await generateInvoicePdfBytes({
      invoiceNumber: 'INV-LOCAL-001',
      invoiceDate: '2026-12-26',
      dueDate: '2027-01-02',
      status: 'partial',
      farmerName: 'Ramesh Kumar Verma',
      farmerMobile: '9876543210',
      villageName: 'Barabanki',
      district: 'Barabanki',
      equipmentName: 'Mahindra Arjun 555 DI',
      serviceSummary: '5 hrs rotavator tilling',
      quantity: 5,
      unitLabel: 'hrs',
      unitRate: 750,
      subtotal: 3750,
      additionalCharges: 0,
      discount: 0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 3750,
      paidAmount: 2000,
      balanceAmount: 1750,
    })

    const header = new TextDecoder().decode(bytes.slice(0, 5))
    expect(header).toBe('%PDF-')
    expect(bytes.byteLength).toBeGreaterThan(1000)

    const loaded = await PDFDocument.load(bytes)
    expect(loaded.getPageCount()).toBe(1)
    expect(loaded.getTitle()).toContain('INV-LOCAL-001')
  })

  it('safely strips non-WinAnsi characters (Devanagari / rupee symbol) without throwing', async () => {
    const bytes = await generateInvoicePdfBytes({
      invoiceNumber: 'INV-TEST-HI',
      invoiceDate: '2026-12-26',
      status: 'unpaid',
      farmerName: 'रामचंद्र वर्मा (Ramchandra Verma)',
      serviceSummary: '₹5,000 कृषि सेवा',
      quantity: 1,
      unitLabel: 'flat',
      unitRate: 5000,
      subtotal: 5000,
      additionalCharges: 250,
      discount: 100,
      taxRate: 5,
      taxAmount: 257.5,
      totalAmount: 5407.5,
      paidAmount: 0,
      balanceAmount: 5407.5,
    })

    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
    const loaded = await PDFDocument.load(bytes)
    expect(loaded.getPageCount()).toBe(1)
  })
})
