import { describe, it, expect } from 'vitest'
import {
  convertBighaToAcres,
  calculateToolSettlement,
  calculateGroupDiscount,
} from '../calculations'

describe('KrishiFleet OS — Hackathon Rule Extensions', () => {
  it('requires an explicit local bigha-to-acre conversion factor', () => {
    expect(() => convertBighaToAcres(5, null)).toThrow()
    expect(() => convertBighaToAcres(5, 0)).toThrow()
    expect(convertBighaToAcres(4, 0.625)).toBe(2.5)
  })

  it('calculates small tool deposit refund and extra payable accurately', () => {
    const refund = calculateToolSettlement({
      depositPaid: 1000,
      rentalDays: 2,
      dailyRate: 300,
      overdueDays: 0,
      lateFeePerDay: 100,
      damageDeduction: 0,
    })
    expect(refund.totalCharges).toBe(600)
    expect(refund.depositRefund).toBe(400)
    expect(refund.balancePayable).toBe(0)

    const extra = calculateToolSettlement({
      depositPaid: 1000,
      rentalDays: 3,
      dailyRate: 300,
      overdueDays: 2,
      lateFeePerDay: 150,
      damageDeduction: 200,
    })
    expect(extra.totalCharges).toBe(1400)
    expect(extra.depositRefund).toBe(0)
    expect(extra.balancePayable).toBe(400)
  })

  it('calculates Sarpanch / group booking discounts capped safely', () => {
    expect(calculateGroupDiscount(10000, 10)).toEqual({
      discountAmount: 1000,
      finalAmount: 9000,
    })
    expect(calculateGroupDiscount(1000, 80)).toEqual({
      discountAmount: 500,
      finalAmount: 500,
    })
  })
})
