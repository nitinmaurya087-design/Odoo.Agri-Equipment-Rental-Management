/**
 * Pure, testable financial and operational calculation utilities for KrishiFleet OS.
 * All invoice totals are strictly GST-free as required by project specification.
 */

export function calculateInvoiceTotals(input: {
  quantity: number
  unitRate: number
  additionalCharges?: number
  discount?: number
}) {
  const qty = Math.max(0, Number(input.quantity) || 0)
  const rate = Math.max(0, Number(input.unitRate) || 0)
  const additional = Math.max(0, Number(input.additionalCharges) || 0)
  const discount = Math.max(0, Number(input.discount) || 0)

  const subtotal = Math.round(qty * rate * 100) / 100
  const totalAmount = Math.max(0, Math.round((subtotal + additional - discount) * 100) / 100)

  return {
    subtotal,
    additionalCharges: additional,
    discount,
    gstAmount: 0,
    totalAmount,
  }
}

export function hasTimeOverlap(
  aStart: string | Date,
  aEnd: string | Date,
  bStart: string | Date,
  bEnd: string | Date
): boolean {
  const s1 = new Date(aStart).getTime()
  const e1 = new Date(aEnd).getTime()
  const s2 = new Date(bStart).getTime()
  const e2 = new Date(bEnd).getTime()
  if ([s1, e1, s2, e2].some((t) => Number.isNaN(t))) return false
  return s1 < e2 && e1 > s2
}

export function validatePaymentAmount(balanceDue: number, paymentAmount: number): {
  valid: boolean
  error?: string
  newBalance?: number
  newStatus?: 'unpaid' | 'partial' | 'paid'
} {
  const balance = Math.max(0, Math.round(Number(balanceDue) * 100) / 100)
  const amount = Math.round(Number(paymentAmount) * 100) / 100

  if (Number.isNaN(amount) || amount <= 0) {
    return { valid: false, error: 'Payment amount must be greater than zero.' }
  }
  if (amount > balance + 0.01) {
    return {
      valid: false,
      error: `Payment exceeds remaining balance of ₹${balance}.`,
    }
  }
  const newBalance = Math.max(0, Math.round((balance - amount) * 100) / 100)
  const newStatus = newBalance === 0 ? 'paid' : 'partial'
  return { valid: true, newBalance, newStatus }
}

export function calculateFuelMetrics(input: {
  quantityLitres: number
  totalCost: number
  operatingHours?: number
}) {
  const litres = Math.max(0, Number(input.quantityLitres) || 0)
  const cost = Math.max(0, Number(input.totalCost) || 0)
  const hours = Math.max(0, Number(input.operatingHours) || 0)

  const costPerLitre = litres > 0 ? Math.round((cost / litres) * 100) / 100 : 0
  const litresPerHour = hours > 0 ? Math.round((litres / hours) * 100) / 100 : 0
  const costPerHour = hours > 0 ? Math.round((cost / hours) * 100) / 100 : 0

  return { costPerLitre, litresPerHour, costPerHour }
}

export function calculateOperatorPayout(input: {
  rateType: 'hourly' | 'per_job'
  rateAmount: number
  jobs: Array<{ id: string; operatingHours: number; status: string }>
  alreadyPaidJobIds: Set<string>
}) {
  const eligible = input.jobs.filter(
    (j) => j.status === 'completed' && !input.alreadyPaidJobIds.has(j.id)
  )
  const totalHours = eligible.reduce((s, j) => s + Math.max(0, Number(j.operatingHours) || 0), 0)
  const rate = Math.max(0, Number(input.rateAmount) || 0)

  const payableAmount =
    input.rateType === 'hourly'
      ? Math.round(totalHours * rate * 100) / 100
      : Math.round(eligible.length * rate * 100) / 100

  return {
    eligibleJobs: eligible,
    totalJobs: eligible.length,
    totalHours: Math.round(totalHours * 100) / 100,
    payableAmount,
  }
}

export function calculateSubsidyEstimate(input: {
  purchasePrice: number
  eligibleAmount?: number
  subsidyPercentage?: number
}) {
  const price = Math.max(0, Number(input.purchasePrice) || 0)
  const eligible = Math.max(0, Number(input.eligibleAmount ?? price) || 0)
  const pct = Math.min(100, Math.max(0, Number(input.subsidyPercentage ?? 40)))
  const estimatedSubsidy = Math.round(((eligible * pct) / 100) * 100) / 100

  return {
    purchasePrice: price,
    eligibleAmount: eligible,
    subsidyPercentage: pct,
    estimatedSubsidy,
  }
}

export function validateToolRentalStock(availableStock: number, requestedQty: number): {
  valid: boolean
  error?: string
  remainingStock?: number
} {
  const avail = Math.max(0, Math.floor(Number(availableStock) || 0))
  const req = Math.floor(Number(requestedQty) || 0)
  if (req <= 0) return { valid: false, error: 'Rental quantity must be at least 1.' }
  if (req > avail) {
    return { valid: false, error: `Only ${avail} unit(s) available in stock.` }
  }
  return { valid: true, remainingStock: avail - req }
}

export function calculateMachineMetrics(input: {
  grossRevenue: number
  fuelCost: number
  maintenanceCost: number
  availableHours: number
  operatingHours: number
}) {
  const rev = Number(input.grossRevenue) || 0
  const fuel = Number(input.fuelCost) || 0
  const maint = Number(input.maintenanceCost) || 0
  const avail = Math.max(0, Number(input.availableHours) || 0)
  const ops = Math.max(0, Number(input.operatingHours) || 0)

  const netContribution = Math.round((rev - fuel - maint) * 100) / 100
  const utilizationPercent =
    avail > 0 ? Math.min(100, Math.round((ops / avail) * 10000) / 100) : 0

  return {
    grossRevenue: rev,
    fuelCost: fuel,
    maintenanceCost: maint,
    netContribution,
    utilizationPercent,
  }
}

export function convertBighaToAcres(bigha: number, localConversionFactor: number | null | undefined): number {
  const value = Number(bigha)
  const factor = Number(localConversionFactor)
  if (Number.isNaN(value) || value < 0) {
    throw new Error('Bigha area must be a non-negative number.')
  }
  if (!factor || Number.isNaN(factor) || factor <= 0) {
    throw new Error('Local bigha-to-acre conversion factor is required.')
  }
  return Math.round(value * factor * 10000) / 10000
}

export function calculateToolSettlement(input: {
  depositPaid: number
  rentalDays: number
  dailyRate: number
  overdueDays?: number
  lateFeePerDay?: number
  damageDeduction?: number
}) {
  const deposit = Math.max(0, Number(input.depositPaid) || 0)
  const rentalCharge = Math.max(0, Number(input.rentalDays) || 0) * Math.max(0, Number(input.dailyRate) || 0)
  const lateFee = Math.max(0, Number(input.overdueDays) || 0) * Math.max(0, Number(input.lateFeePerDay) || 0)
  const damage = Math.max(0, Number(input.damageDeduction) || 0)

  const totalCharges = Math.round((rentalCharge + lateFee + damage) * 100) / 100
  const depositRefund = Math.max(0, Math.round((deposit - totalCharges) * 100) / 100)
  const balancePayable = Math.max(0, Math.round((totalCharges - deposit) * 100) / 100)

  return { rentalCharge, lateFee, damage, totalCharges, depositRefund, balancePayable }
}

export function calculateGroupDiscount(amount: number, discountPercent: number) {
  const base = Math.max(0, Number(amount) || 0)
  const pct = Math.min(50, Math.max(0, Number(discountPercent) || 0))
  const discountAmount = Math.round(((base * pct) / 100) * 100) / 100
  return { discountAmount, finalAmount: Math.round((base - discountAmount) * 100) / 100 }
}
