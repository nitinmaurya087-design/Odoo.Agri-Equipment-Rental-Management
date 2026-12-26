export const DEFAULT_R2_MAX_TOTAL_BYTES = 9 * 1024 * 1024 * 1024 // 9 GB (below 10 GB free tier)
export const DEFAULT_R2_MAX_MONTHLY_UPLOADS = 500_000 // 50% of 1M free-tier Class A ops/month

export interface StorageBudgetConfig {
  uploadsEnabled: boolean
  maxTotalBytes: number
  maxMonthlyUploads: number
  baselineBytes: number
  baselineMonthlyUploads: number
}

export interface StorageBudgetCheck {
  allowed: boolean
  status: 200 | 429 | 503
  reason?: string
  remainingBytes: number
  remainingUploads: number
}

interface MonthlyUsageState {
  monthKey: string
  uploads: number
  reservedBytes: number
}

function currentMonthKey(now = new Date()): string {
  const year = now.getUTCFullYear()
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

let usageState: MonthlyUsageState = {
  monthKey: currentMonthKey(),
  uploads: 0,
  reservedBytes: 0,
}

function syncMonth(now = new Date()): MonthlyUsageState {
  const key = currentMonthKey(now)
  if (usageState.monthKey !== key) {
    usageState = { monthKey: key, uploads: 0, reservedBytes: 0 }
  }
  return usageState
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw || raw.trim() === '') return fallback
  const parsed = Number(raw)
  if (!Number.isFinite(parsed) || parsed < 0) return fallback
  return Math.floor(parsed)
}

export function getStorageBudgetConfig(
  env: Record<string, string | undefined> = process.env
): StorageBudgetConfig {
  const enabledRaw = (env.R2_UPLOADS_ENABLED ?? 'true').trim().toLowerCase()
  const uploadsEnabled = enabledRaw !== 'false' && enabledRaw !== '0' && enabledRaw !== 'no'
  return {
    uploadsEnabled,
    maxTotalBytes: parsePositiveInt(env.R2_MAX_TOTAL_BYTES, DEFAULT_R2_MAX_TOTAL_BYTES),
    maxMonthlyUploads: parsePositiveInt(env.R2_MAX_MONTHLY_UPLOADS, DEFAULT_R2_MAX_MONTHLY_UPLOADS),
    baselineBytes: parsePositiveInt(env.R2_TRACKED_STORAGE_BYTES, 0),
    baselineMonthlyUploads: parsePositiveInt(env.R2_TRACKED_MONTHLY_UPLOADS, 0),
  }
}

export function checkUploadBudget(
  requestedBytes: number,
  env: Record<string, string | undefined> = process.env,
  now = new Date()
): StorageBudgetCheck {
  const cfg = getStorageBudgetConfig(env)
  const state = syncMonth(now)

  const usedBytes = cfg.baselineBytes + state.reservedBytes
  const usedUploads = cfg.baselineMonthlyUploads + state.uploads
  const remainingBytes = Math.max(0, cfg.maxTotalBytes - usedBytes)
  const remainingUploads = Math.max(0, cfg.maxMonthlyUploads - usedUploads)

  if (!cfg.uploadsEnabled) {
    return {
      allowed: false,
      status: 503,
      reason: 'Storage uploads are currently disabled by R2_UPLOADS_ENABLED.',
      remainingBytes,
      remainingUploads,
    }
  }

  if (usedUploads + 1 > cfg.maxMonthlyUploads) {
    return {
      allowed: false,
      status: 429,
      reason: 'Monthly R2 free-tier upload budget has been reached. Uploads are temporarily blocked.',
      remainingBytes,
      remainingUploads: 0,
    }
  }

  const safeBytes = Math.max(0, Math.floor(requestedBytes))
  if (usedBytes + safeBytes > cfg.maxTotalBytes) {
    return {
      allowed: false,
      status: 429,
      reason: 'R2 free-tier storage byte budget has been reached. Delete unused files or increase R2_MAX_TOTAL_BYTES.',
      remainingBytes,
      remainingUploads,
    }
  }

  return {
    allowed: true,
    status: 200,
    remainingBytes: remainingBytes - safeBytes,
    remainingUploads: remainingUploads - 1,
  }
}

export function recordReservedUpload(bytes: number, now = new Date()): void {
  const state = syncMonth(now)
  state.uploads += 1
  state.reservedBytes += Math.max(0, Math.floor(bytes))
}

export function resetStorageBudgetStateForTests(now = new Date()): void {
  usageState = {
    monthKey: currentMonthKey(now),
    uploads: 0,
    reservedBytes: 0,
  }
}
