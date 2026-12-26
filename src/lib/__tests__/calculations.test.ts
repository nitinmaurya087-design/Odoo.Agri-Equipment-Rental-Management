import { describe, it, expect } from 'vitest'
import {
  calculateInvoiceTotals,
  hasTimeOverlap,
  validatePaymentAmount,
  calculateFuelMetrics,
  calculateOperatorPayout,
  calculateSubsidyEstimate,
  validateToolRentalStock,
  calculateMachineMetrics,
} from '../calculations'
import { renderMessageTemplate } from '../notifications'

describe('KrishiFleet OS — Financial & Operational Business Rules', () => {
  it('calculates GST-free invoices accurately with additional charges and discounts', () => {
    const res = calculateInvoiceTotals({
      quantity: 4,
      unitRate: 650,
      additionalCharges: 200,
      discount: 100,
    })
    expect(res.subtotal).toBe(2600)
    expect(res.gstAmount).toBe(0)
    expect(res.totalAmount).toBe(2700)
  })

  it('prevents negative invoice totals when discount exceeds charges', () => {
    const res = calculateInvoiceTotals({ quantity: 1, unitRate: 500, discount: 1000 })
    expect(res.totalAmount).toBe(0)
  })

  it('detects overlapping booking/allocation intervals correctly', () => {
    expect(
      hasTimeOverlap(
        '2026-12-26T08:00:00Z',
        '2026-12-26T12:00:00Z',
        '2026-12-26T11:00:00Z',
        '2026-12-26T15:00:00Z'
      )
    ).toBe(true)

    expect(
      hasTimeOverlap(
        '2026-12-26T08:00:00Z',
        '2026-12-26T10:00:00Z',
        '2026-12-26T10:00:00Z',
        '2026-12-26T12:00:00Z'
      )
    ).toBe(false)
  })

  it('supports partial payments and blocks overpayments', () => {
    const partial = validatePaymentAmount(5000, 2000)
    expect(partial.valid).toBe(true)
    expect(partial.newBalance).toBe(3000)
    expect(partial.newStatus).toBe('partial')

    const full = validatePaymentAmount(3000, 3000)
    expect(full.valid).toBe(true)
    expect(full.newBalance).toBe(0)
    expect(full.newStatus).toBe('paid')

    const over = validatePaymentAmount(3000, 3500)
    expect(over.valid).toBe(false)

    const zero = validatePaymentAmount(3000, 0)
    expect(zero.valid).toBe(false)
  })

  it('calculates fuel cost per litre and L/hr consumption accurately', () => {
    const res = calculateFuelMetrics({
      quantityLitres: 20,
      totalCost: 1900,
      operatingHours: 5,
    })
    expect(res.costPerLitre).toBe(95)
    expect(res.litresPerHour).toBe(4)
    expect(res.costPerHour).toBe(380)
  })

  it('calculates operator payouts from completed unpaid jobs only (no double payout)', () => {
    const jobs = [
      { id: 'j1', operatingHours: 5, status: 'completed' },
      { id: 'j2', operatingHours: 3, status: 'completed' },
      { id: 'j3', operatingHours: 4, status: 'cancelled' },
    ]
    const alreadyPaid = new Set(['j2'])

    const hourly = calculateOperatorPayout({
      rateType: 'hourly',
      rateAmount: 150,
      jobs,
      alreadyPaidJobIds: alreadyPaid,
    })
    expect(hourly.totalJobs).toBe(1)
    expect(hourly.totalHours).toBe(5)
    expect(hourly.payableAmount).toBe(750)

    const perJob = calculateOperatorPayout({
      rateType: 'per_job',
      rateAmount: 800,
      jobs,
      alreadyPaidJobIds: new Set(),
    })
    expect(perJob.totalJobs).toBe(2)
    expect(perJob.payableAmount).toBe(1600)
  })

  it('calculates configurable 40% subsidy estimate cleanly', () => {
    const def = calculateSubsidyEstimate({ purchasePrice: 2500000 })
    expect(def.subsidyPercentage).toBe(40)
    expect(def.estimatedSubsidy).toBe(1000000)

    const custom = calculateSubsidyEstimate({
      purchasePrice: 2500000,
      eligibleAmount: 2000000,
      subsidyPercentage: 25,
    })
    expect(custom.estimatedSubsidy).toBe(500000)
  })

  it('prevents renting more small tools than available stock', () => {
    expect(validateToolRentalStock(3, 4).valid).toBe(false)
    expect(validateToolRentalStock(3, 0).valid).toBe(false)
    const ok = validateToolRentalStock(3, 2)
    expect(ok.valid).toBe(true)
    expect(ok.remainingStock).toBe(1)
  })

  it('calculates machine net contribution and utilization without double counting', () => {
    const res = calculateMachineMetrics({
      grossRevenue: 50000,
      fuelCost: 12000,
      maintenanceCost: 3000,
      availableHours: 100,
      operatingHours: 72.5,
    })
    expect(res.netContribution).toBe(35000)
    expect(res.utilizationPercent).toBe(72.5)
  })

  it('renders Hindi notification templates with farmer variables', () => {
    const out = renderMessageTemplate(
      'नमस्ते {{farmer_name}} जी, बकाया ₹{{pending_amount}}।',
      { farmer_name: 'राजेश', pending_amount: 1500 }
    )
    expect(out).toBe('नमस्ते राजेश जी, बकाया ₹1500।')
  })
})
