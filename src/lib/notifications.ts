import type { SupabaseClient } from '@supabase/supabase-js'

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

/**
 * Inserts an in-app notification record. External SMS/WhatsApp/Push delivery
 * stays marked as 'pending_config' until a real provider is configured.
 */
export async function createInAppNotification(
  supabase: SupabaseClient,
  payload: NotificationPayload
) {
  return supabase.from('notifications').insert({
    title: payload.title,
    message: payload.message,
    type: payload.type,
    category: payload.category || payload.type,
    priority: payload.priority || 'medium',
    link: payload.link || null,
    farmer_id: payload.farmer_id || null,
    booking_id: payload.booking_id || null,
    equipment_id: payload.equipment_id || null,
    invoice_id: payload.invoice_id || null,
    delivery_channel: 'in_app',
    delivery_status: 'delivered',
    is_read: false,
  })
}

export function renderMessageTemplate(
  template: string,
  variables: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    key in variables ? String(variables[key]) : `{{${key}}}`
  )
}
