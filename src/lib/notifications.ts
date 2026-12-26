import { query } from './db'

export interface NotificationPayload {
  title: string
  message: string
  type: 'booking' | 'maintenance' | 'breakdown' | 'payment' | 'tool_overdue' | 'system'
  category?: string
  priority?: 'low' | 'medium' | 'high' | 'critical'
  link?: string
  farmer_id?: string | null
  booking_id?: string | null
  equipment_id?: string | null
  invoice_id?: string | null
}

export async function createInAppNotification(payload: NotificationPayload) {
  return query(
    `INSERT INTO notifications
      (title, message, type, category, priority, link, farmer_id, booking_id, equipment_id, invoice_id, delivery_channel, delivery_status, is_read)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'in_app','delivered',FALSE)`,
    [
      payload.title,
      payload.message,
      payload.type,
      payload.category || payload.type,
      payload.priority || 'medium',
      payload.link || null,
      payload.farmer_id || null,
      payload.booking_id || null,
      payload.equipment_id || null,
      payload.invoice_id || null,
    ]
  )
}

export function renderMessageTemplate(
  template: string,
  variables: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    key in variables ? String(variables[key]) : `{{${key}}}`
  )
}
