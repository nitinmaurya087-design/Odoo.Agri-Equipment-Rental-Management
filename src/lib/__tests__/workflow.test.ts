import { describe, it, expect } from 'vitest'
import {
  hasTimeOverlap,
  calculateInvoiceTotals,
  validatePaymentAmount,
  calculateOperatorPayout,
  calculateFuelMetrics,
  calculateMachineMetrics,
} from '../calculations'

describe('KrishiFleet OS — End-to-End Business Workflow Simulation', () => {
  it('executes full rental lifecycle: conflict check → invoice → partial/full payment → payout → profitability', () => {
    // 1. Existing confirmed booking on Tractor A (08:00–12:00)
    const existingStart = '2026-12-27T08:00:00Z'
    const existingEnd = '2026-12-27T12:00:00Z'

    // Conflicting booking attempt (10:00–14:00) MUST be blocked
    expect(
      hasTimeOverlap(existingStart, existingEnd, '2026-12-27T10:00:00Z', '2026-12-27T14:00:00Z')
    ).toBe(true)

    // Non-overlapping booking (13:00–17:00) allowed
    expect(
      hasTimeOverlap(existingStart, existingEnd, '2026-12-27T13:00:00Z', '2026-12-27T17:00:00Z')
    ).toBe(false)

    // 2. Job completed: 4 operating hours @ ₹750/hr, ₹200 transport, ₹100 discount (GST-free)
    const inv = calculateInvoiceTotals({
      quantity: 4,
      unitRate: 750,
      additionalCharges: 200,
      discount: 100,
    })
    expect(inv.totalAmount).toBe(3100)
    expect(inv.gstAmount).toBe(0)

    // 3. Partial payment ₹1500
    const p1 = validatePaymentAmount(inv.totalAmount, 1500)
    expect(p1.valid).toBe(true)
    expect(p1.newBalance).toBe(1600)
    expect(p1.newStatus).toBe('partial')

    // 4. Overpayment attempt ₹2000 blocked
    expect(validatePaymentAmount(p1.newBalance!, 2000).valid).toBe(false)

    // 5. Remaining payment ₹1600 settles invoice
    const p2 = validatePaymentAmount(p1.newBalance!, 1600)
    expect(p2.valid).toBe(true)
    expect(p2.newBalance).toBe(0)
    expect(p2.newStatus).toBe('paid')

    // 6. Operator payout @ ₹150/hr for 4 completed hrs
    const payout1 = calculateOperatorPayout({
      rateType: 'hourly',
      rateAmount: 150,
      jobs: [{ id: 'job-1', operatingHours: 4, status: 'completed' }],
      alreadyPaidJobIds: new Set(),
    })
    expect(payout1.payableAmount).toBe(600)

    // Duplicate payout for same job blocked
    const payoutDup = calculateOperatorPayout({
      rateType: 'hourly',
      rateAmount: 150,
      jobs: [{ id: 'job-1', operatingHours: 4, status: 'completed' }],
      alreadyPaidJobIds: new Set(['job-1']),
    })
    expect(payoutDup.totalJobs).toBe(0)
    expect(payoutDup.payableAmount).toBe(0)

    // 7. Fuel entry: 10L @ ₹950 total
    const fuel = calculateFuelMetrics({ quantityLitres: 10, totalCost: 950, operatingHours: 4 })
    expect(fuel.costPerLitre).toBe(95)
    expect(fuel.litresPerHour).toBe(2.5)

    // 8. Machine profitability (revenue - fuel - maintenance)
    const metrics = calculateMachineMetrics({
      grossRevenue: inv.totalAmount,
      fuelCost: 950,
      maintenanceCost: 250,
      availableHours: 8,
      operatingHours: 4,
    })
    expect(metrics.netContribution).toBe(1900)
    expect(metrics.utilizationPercent).toBe(50)
  })
})
