import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseConfig, isSupabaseConfigured } from './config'

export { isSupabaseConfigured }

export function createClient() {
  const { url, anonKey } = getSupabaseConfig()
  return createBrowserClient(url, anonKey)
}
