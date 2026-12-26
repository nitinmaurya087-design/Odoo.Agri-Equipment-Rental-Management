import { describe, expect, it } from 'vitest'
import {
  calculateContractTotal,
  computeMaintenanceAlert,
  shouldAutoCreateMaintenanceTask,
  validateRuntimeMeter,
  validateStockMovement,
} from '../erp-rules'

describe('ERP + CRM business rules', () => {
  it('prevents invalid runtime meter decreases unless admin provides documented reason', () => {
    expect(
      validateRuntimeMeter({
        previousHours: 120,
        newHours: 135,
        isAdmin: false,
        isCorrectionRequested: false,
      })
    ).toEqual({ valid: true, delta: 15 })

    const rejected = validateRuntimeMeter({
      previousHours: 120,
      newHours: 100,
      isAdmin: false,
      isCorrectionRequested: false,
    })
    expect(rejected.valid).toBe(false)

    const rejectedNoReason = validateRuntimeMeter({
      previousHours: 120,
      newHours: 100,
      isAdmin: true,
      isCorrectionRequested: true,
      correctionReason: 'ok',
    })
    expect(rejectedNoReason.valid).toBe(false)

    const allowedAdmin = validateRuntimeMeter({
      previousHours: 120,
      newHours: 100,
      isAdmin: true,
      isCorrectionRequested: true,
      correctionReason: 'Replaced faulty hour meter sensor',
    })
    expect(allowedAdmin.valid).toBe(true)
    expect(allowedAdmin.delta).toBe(-20)
  })

  it('computes preventive maintenance alerts accurately', () => {
    expect(computeMaintenanceAlert(100, 250)).toEqual({
      remainingHours: 150,
      alertLevel: 'ok',
      blockAssignment: false,
    })
    expect(computeMaintenanceAlert(230, 250)).toEqual({
      remainingHours: 20,
      alertLevel: 'upcoming',
      blockAssignment: false,
    })
    expect(computeMaintenanceAlert(250, 250)).toEqual({
      remainingHours: 0,
      alertLevel: 'due',
      blockAssignment: true,
    })
    expect(computeMaintenanceAlert(265, 250)).toEqual({
      remainingHours: -15,
      alertLevel: 'overdue',
      blockAssignment: true,
    })
  })

  it('calculates GST-free contract totals and triggers auto maintenance tasks on failure', () => {
    expect(
      calculateContractTotal({
        unitRate: 1200,
        durationUnits: 5,
        damageCharges: 500,
        lateReturnCharges: 300,
      })
    ).toBe(6800)

    expect(shouldAutoCreateMaintenanceTask('PASS')).toBe(false)
    expect(shouldAutoCreateMaintenanceTask('FAIL')).toBe(true)
    expect(shouldAutoCreateMaintenanceTask('NEEDS_REPAIR')).toBe(true)
  })

  it('prevents negative spare-part inventory on maintenance consumption', () => {
    expect(
      validateStockMovement({ currentQty: 10, movementType: 'purchase', quantity: 5 })
    ).toEqual({ valid: true, nextQty: 15, delta: 5 })

    expect(
      validateStockMovement({ currentQty: 4, movementType: 'maintenance_use', quantity: 3 })
    ).toEqual({ valid: true, nextQty: 1, delta: -3 })

    const blocked = validateStockMovement({
      currentQty: 2,
      movementType: 'maintenance_use',
      quantity: 5,
    })
    expect(blocked.valid).toBe(false)
    expect(blocked.nextQty).toBe(2)
  })
})
