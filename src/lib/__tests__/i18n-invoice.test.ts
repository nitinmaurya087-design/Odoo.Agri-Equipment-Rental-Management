import { describe, expect, it } from 'vitest'
import { TRANSLATIONS, translate, formatLocaleCurrency } from '../i18n'
import { buildInvoiceHtml } from '../invoice-pdf'

describe('English / Hindi i18n system', () => {
  it('has 100% key parity between English and Hindi dictionaries', () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort()
    const hiKeys = Object.keys(TRANSLATIONS.hi).sort()
    expect(hiKeys).toEqual(enKeys)
  })

  it('returns accurate natural Hindi labels for core agricultural terms', () => {
    expect(translate('hi', 'nav.dashboard')).toBe('डैशबोर्ड')
    expect(translate('hi', 'nav.farmerRegistration')).toBe('किसान पंजीकरण')
    expect(translate('hi', 'nav.jobs')).toBe('खेत संचालन')
    expect(translate('hi', 'invoice.generate')).toBe('बिल बनाएं')
    expect(translate('hi', 'map.locateMe')).toBe('मेरी लोकेशन देखें')
    expect(translate('hi', 'map.stopTracking')).toBe('ट्रैकिंग बंद करें')
    expect(translate('hi', 'status.completed')).toBe('पूरा हुआ')
    expect(translate('hi', 'status.pending')).toBe('लंबित')
  })

  it('formats INR currency consistently in en-IN and hi-IN locales', () => {
    expect(formatLocaleCurrency(10000, 'en')).toContain('10,000')
    expect(formatLocaleCurrency(10000, 'hi')).toContain('10,000')
  })
})

describe('Bilingual Invoice PDF HTML generator', () => {
  const sample = {
    invoiceNo: 'INV-2026-102',
    bookingNo: 'BKG-2026-042',
    farmerName: 'Harishchandra Mishra',
    village: 'Barabanki',
    equipmentName: 'John Deere 5310',
    serviceSummary: '5 hrs deep ploughing',
    quantity: 5,
    unitLabel: 'hrs',
    rate: 2000,
    issuedDate: '2026-12-20',
    dueDate: '2026-12-27',
    subtotal: 10000,
    discount: 0,
    taxRate: 0,
    taxAmount: 0,
    total: 10000,
    paidAmount: 0,
    status: 'Unpaid',
  }

  it('renders English GST-free invoice with balance and proper escaping', () => {
    const html = buildInvoiceHtml(sample, 'en')
    expect(html).toContain('lang="en"')
    expect(html).toContain('INV-2026-102')
    expect(html).toContain('GST-Free Agricultural Service')
    expect(html).toContain('10,000')
  })

  it('renders Hindi invoice with Noto Sans Devanagari font and proper Hindi headings', () => {
    const html = buildInvoiceHtml(sample, 'hi')
    expect(html).toContain('lang="hi"')
    expect(html).toContain('Noto Sans Devanagari')
    expect(html).toContain('बिल नंबर')
    expect(html).toContain('कुल राशि')
    expect(html).toContain('शेष बकाया')
    expect(html).toContain('GST-मुक्त कृषि सेवा')
    // Proper nouns must remain untranslated
    expect(html).toContain('Harishchandra Mishra')
    expect(html).toContain('INV-2026-102')
  })

  it('handles long farmer names, long addresses, large amounts, discounts, extra charges, and HTML escaping', () => {
    const html = buildInvoiceHtml(
      {
        ...sample,
        farmerName: 'Shri Ramchandra Pratap Singh Chauhan <script>alert(1)</script>',
        village: 'Gram Post Mohammadpur Khala, Tehsil Fatehpur, District Barabanki, Uttar Pradesh 225305',
        subtotal: 1200000,
        additionalCharges: 50000,
        discount: 5000,
        taxRate: 0,
        taxAmount: 0,
        total: 1245000,
        paidAmount: 245000,
        status: 'partial',
      },
      'hi'
    )
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('12,45,000')
    expect(html).toContain('10,00,000')
    expect(html).toContain('2,45,000')
    expect(html).toContain('GST-मुक्त कृषि सेवा')
  })
})
