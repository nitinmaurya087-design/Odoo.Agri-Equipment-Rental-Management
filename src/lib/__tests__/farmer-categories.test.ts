import { describe, expect, it } from 'vitest'
import {
  FARMER_CATEGORIES,
  applyFarmerCategoryToNotes,
  extractFarmerCategory,
  stripFarmerCategory,
} from '../farmer-categories'

describe('farmer category helpers', () => {
  it('defines bilingual farmer categories', () => {
    expect(FARMER_CATEGORIES.length).toBeGreaterThanOrEqual(6)
    expect(FARMER_CATEGORIES.some((c) => c.value === 'Small / Marginal')).toBe(true)
    expect(FARMER_CATEGORIES.some((c) => c.value === 'Organic')).toBe(true)
  })

  it('packs, extracts, and strips category tags cleanly', () => {
    const packed = applyFarmerCategoryToNotes('Organic', 'Wheat & Rice')
    expect(packed).toBe('[Category: Organic] Wheat & Rice')
    expect(extractFarmerCategory(packed)).toBe('Organic')
    expect(stripFarmerCategory(packed)).toBe('Wheat & Rice')

    const updated = applyFarmerCategoryToNotes('Large / Commercial', packed)
    expect(updated).toBe('[Category: Large / Commercial] Wheat & Rice')
    expect(extractFarmerCategory(updated)).toBe('Large / Commercial')

    expect(extractFarmerCategory(null)).toBe('General')
    expect(extractFarmerCategory('Just a plain note')).toBe('General')
    expect(applyFarmerCategoryToNotes('General', packed)).toBe('Wheat & Rice')
  })
})
