import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api/auth'
import { query, withTransaction } from '@/lib/db'
import { computeMaintenanceAlert } from '@/lib/erp-rules'
import { generateCode } from '@/lib/utils'
import { createInAppNotification } from '@/lib/notifications'

/**
 * Idempotent preventive maintenance scheduler check.
 * Scans active equipment engine-hour meters against next_service_hours and creates
 * a preventive maintenance task only when no open preventive task already exists.
 */
export async function POST() {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse || !user) return errorResponse!

  try {
    const result = await withTransaction(async (client) => {
      const assetsRes = await client.query<{
        id: string
        name: string
        current_engine_hours: string
        next_service_hours: string
      }>(
        `SELECT id, name, current_engine_hours, next_service_hours
         FROM equipment WHERE is_archived = FALSE ORDER BY name ASC`
      )

      const createdTasks: Array<{ taskCode: string; equipmentId: string; equipmentName: string; alertLevel: string }> = []
      const alerts: Array<{ equipmentId: string; name: string; alertLevel: string; remainingHours: number }> = []

      for (const eq of assetsRes.rows) {
        const alert = computeMaintenanceAlert(
          Number(eq.current_engine_hours || 0),
          Number(eq.next_service_hours || 250)
        )
        if (alert.alertLevel === 'ok') continue
        alerts.push({
          equipmentId: eq.id,
          name: eq.name,
          alertLevel: alert.alertLevel,
          remainingHours: alert.remainingHours,
        })

        // Duplicate prevention: skip if an open preventive task already exists for this asset
        const existing = await client.query<{ id: string }>(
          `SELECT id FROM maintenance_tasks
           WHERE equipment_id = $1
             AND task_type = 'preventive'
             AND status IN ('open', 'assigned', 'in_progress', 'awaiting_reinspection')
           LIMIT 1`,
          [eq.id]
        )
        if (existing.rows.length > 0) continue

        const taskCode = generateCode('PM')
        await client.query(
          `INSERT INTO maintenance_tasks (
             task_code, equipment_id, task_type, priority, failure_category,
             title, description, status, created_by
           ) VALUES ($1,$2,'preventive',$3,'scheduled_service',$4,$5,'open',$6)`,
          [
            taskCode,
            eq.id,
            alert.alertLevel === 'overdue' ? 'critical' : alert.alertLevel === 'due' ? 'high' : 'medium',
            `Preventive Service ${alert.alertLevel.toUpperCase()} — ${eq.name}`,
            `Meter ${Number(eq.current_engine_hours || 0)} hrs vs threshold ${Number(eq.next_service_hours || 250)} hrs (${alert.remainingHours} hrs remaining).`,
            user.id,
          ]
        )
        createdTasks.push({
          taskCode,
          equipmentId: eq.id,
          equipmentName: eq.name,
          alertLevel: alert.alertLevel,
        })
      }

      return { checked: assetsRes.rows.length, alerts, createdTasks }
    })

    for (const t of result.createdTasks) {
      await createInAppNotification({
        title: `Service ${t.alertLevel.toUpperCase()}: ${t.equipmentName}`,
        message: `Auto-scheduled preventive maintenance task ${t.taskCode}.`,
        type: 'maintenance',
        priority: t.alertLevel === 'overdue' ? 'critical' : 'high',
        link: '/maintenance',
        equipment_id: t.equipmentId,
      })
    }

    return NextResponse.json({
      checked: result.checked,
      alertsFound: result.alerts.length,
      createdTasks: result.createdTasks,
      checkedAt: new Date().toISOString(),
    })
  } catch {
    return NextResponse.json({ error: 'Could not run preventive maintenance check.' }, { status: 500 })
  }
}

export async function GET() {
  const { errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const assetsRes = await query<{
      id: string
      name: string
      current_engine_hours: string
      next_service_hours: string
    }>(
      `SELECT id, name, current_engine_hours, next_service_hours
       FROM equipment WHERE is_archived = FALSE ORDER BY name ASC`
    )
    const alerts = assetsRes.rows
      .map((eq) => ({
        equipmentId: eq.id,
        name: eq.name,
        ...computeMaintenanceAlert(Number(eq.current_engine_hours || 0), Number(eq.next_service_hours || 250)),
      }))
      .filter((a) => a.alertLevel !== 'ok')
    return NextResponse.json({ checked: assetsRes.rows.length, alerts })
  } catch {
    return NextResponse.json({ error: 'Could not inspect maintenance alerts.' }, { status: 503 })
  }
}
