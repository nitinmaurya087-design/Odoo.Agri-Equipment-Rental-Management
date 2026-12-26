export const FARMER_CATEGORIES = [
  { value: 'Small / Marginal', labelEn: 'Small / Marginal', labelHi: 'लघु / सीमांत' },
  { value: 'Medium', labelEn: 'Medium', labelHi: 'मध्यम' },
  { value: 'Large / Commercial', labelEn: 'Large / Commercial', labelHi: 'बड़े / व्यावसायिक' },
  { value: 'Organic', labelEn: 'Organic', labelHi: 'जैविक' },
  { value: 'Dairy & Allied', labelEn: 'Dairy & Allied', labelHi: 'डेयरी व पशुपालन' },
  { value: 'FPO / Group', labelEn: 'FPO / Group', labelHi: 'किसान समूह / FPO' },
] as const

export type FarmerCategoryValue = (typeof FARMER_CATEGORIES)[number]['value'] | 'General'

const CATEGORY_TAG_RE = /^\[Category:\s*([^\]]+)\]\s*/i

export function extractFarmerCategory(notes?: string | null): string {
  if (!notes) return 'General'
  const match = notes.match(CATEGORY_TAG_RE)
  return match?.[1]?.trim() || 'General'
}

export function stripFarmerCategory(notes?: string | null): string {
  if (!notes) return ''
  return notes.replace(CATEGORY_TAG_RE, '').trim()
}

export function applyFarmerCategoryToNotes(category: string, notes?: string | null): string | null {
  const cleanNotes = stripFarmerCategory(notes)
  const cleanCat = category.trim()
  if (!cleanCat || cleanCat === 'General') {
    return cleanNotes || null
  }
  return cleanNotes ? `[Category: ${cleanCat}] ${cleanNotes}` : `[Category: ${cleanCat}]`
}
