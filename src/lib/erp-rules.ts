export const CRM_STAGES = [
  'new',
  'inquiry',
  'qualified',
  'opportunity',
  'quotation',
  'approved',
  'contracted',
  'won',
  'lost',
] as const

export type CrmStage = (typeof CRM_STAGES)[number]

export const CONTRACT_STATUSES = [
  'draft',
  'quotation',
  'approved',
  'active',
  'extended',
  'overdue',
  'return_pending',
  'closed',
  'cancelled',
] as const

export type ContractStatus = (typeof CONTRACT_STATUSES)[number]

export interface MeterValidationResult {
  valid: boolean
  delta: number
  error?: string
}

/**
 * Validates engine-hour meter readings.
 * Rejects decreasing readings unless an authorized admin logs a documented correction.
 */
export function validateRuntimeMeter(params: {
  previousHours: number
  newHours: number
  isAdmin: boolean
  isCorrectionRequested: boolean
  correctionReason?: string | null
}): MeterValidationResult {
  if (!Number.isFinite(params.newHours) || params.newHours < 0) {
    return { valid: false, delta: 0, error: 'Engine hour reading must be a non-negative number.' }
  }
  const delta = Math.round((params.newHours - params.previousHours) * 100) / 100
  if (delta < 0) {
    if (!params.isAdmin || !params.isCorrectionRequested) {
      return {
        valid: false,
        delta,
        error: `Invalid meter decrease (${params.previousHours} -> ${params.newHours}). Only an admin with a documented correction reason may lower a meter reading.`,
      }
    }
    if (!params.correctionReason || params.correctionReason.trim().length < 5) {
      return {
        valid: false,
        delta,
        error: 'A documented correction reason (min 5 characters) is required for meter decreases.',
      }
    }
  }
  return { valid: true, delta }
}

export interface MaintenanceAlertStatus {
  remainingHours: number
  alertLevel: 'ok' | 'upcoming' | 'due' | 'overdue'
  blockAssignment: boolean
}

/**
 * Computes preventive maintenance alert status from engine-hour meter thresholds.
 */
export function computeMaintenanceAlert(
  currentHours: number,
  nextServiceHours: number,
  upcomingThresholdHours = 25
): MaintenanceAlertStatus {
  const remainingHours = Math.round((nextServiceHours - currentHours) * 100) / 100
  if (remainingHours < 0) {
    return { remainingHours, alertLevel: 'overdue', blockAssignment: true }
  }
  if (remainingHours === 0) {
    return { remainingHours: 0, alertLevel: 'due', blockAssignment: true }
  }
  if (remainingHours <= upcomingThresholdHours) {
    return { remainingHours, alertLevel: 'upcoming', blockAssignment: false }
  }
  return { remainingHours, alertLevel: 'ok', blockAssignment: false }
}

/**
 * Computes GST-free agricultural rental contract total.
 */
export function calculateContractTotal(params: {
  unitRate: number
  durationUnits: number
  damageCharges?: number
  lateReturnCharges?: number
}): number {
  const base = Math.max(0, params.unitRate) * Math.max(0, params.durationUnits)
  const damage = Math.max(0, params.damageCharges || 0)
  const late = Math.max(0, params.lateReturnCharges || 0)
  return Math.round((base + damage + late) * 100) / 100
}

export function shouldAutoCreateMaintenanceTask(
  overallResult: 'PASS' | 'FAIL' | 'NEEDS_REPAIR'
): boolean {
  return overallResult === 'FAIL' || overallResult === 'NEEDS_REPAIR'
}

export function validateStockMovement(params: {
  currentQty: number
  movementType: 'purchase' | 'maintenance_use' | 'adjustment' | 'return'
  quantity: number
}): { valid: boolean; nextQty: number; delta: number; error?: string } {
  const qty = Math.floor(params.quantity)
  if (!Number.isFinite(qty) || qty === 0) {
    return { valid: false, currentQty: params.currentQty, nextQty: params.currentQty, delta: 0, error: 'Quantity must be non-zero.' } as never
  }
  let delta = qty
  if (params.movementType === 'maintenance_use') {
    delta = -Math.abs(qty)
  } else if (params.movementType === 'purchase' || params.movementType === 'return') {
    delta = Math.abs(qty)
  }
  const nextQty = params.currentQty + delta
  if (nextQty < 0) {
    return {
      valid: false,
      nextQty: params.currentQty,
      delta,
      error: `Insufficient stock (${params.currentQty} available, requested ${Math.abs(delta)}). Negative inventory is prevented.`,
    }
  }
  return { valid: true, nextQty, delta }
}
