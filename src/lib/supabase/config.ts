export interface SupabaseConfig {
  url: string
  anonKey: string
  isConfigured: boolean
}

function isValidHttpUrl(value: string | undefined): value is string {
  if (!value || value.includes('placeholder')) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const validKey = Boolean(anonKey && !anonKey.includes('placeholder') && anonKey.trim().length > 10)
  const validUrl = isValidHttpUrl(url)

  return {
    url: validUrl ? url : 'https://placeholder.supabase.co',
    anonKey: validKey ? anonKey!.trim() : 'placeholder-anon-key',
    isConfigured: validUrl && validKey,
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().isConfigured
}
