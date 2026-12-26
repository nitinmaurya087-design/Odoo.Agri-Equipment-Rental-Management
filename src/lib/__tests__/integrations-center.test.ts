import { describe, expect, it } from 'vitest'
import {
  isOdooConfigured,
  mapEquipmentToOdooVehicle,
  mapFarmerToOdooPartner,
  mapInvoiceToOdooMove,
  validateOdooConfig,
} from '../odoo-client'
import { getRazorpayMode } from '../razorpay'

describe('Odoo ERP adapter & Integration Center helpers', () => {
  it('validates Odoo config honestly and detects missing variables', () => {
    expect(isOdooConfigured({})).toBe(false)
    const missing = validateOdooConfig({})
    expect(missing.valid).toBe(false)
    expect(missing.missing).toEqual(['ODOO_URL', 'ODOO_DB', 'ODOO_USERNAME', 'ODOO_API_KEY'])

    const badUrl = validateOdooConfig({
      ODOO_URL: 'not-a-url',
      ODOO_DB: 'krishi',
      ODOO_USERNAME: 'admin',
      ODOO_API_KEY: 'key',
    })
    expect(badUrl.valid).toBe(false)
    expect(badUrl.errors.length).toBeGreaterThan(0)

    const valid = validateOdooConfig({
      ODOO_URL: 'https://odoo.example.com/',
      ODOO_DB: 'krishi',
      ODOO_USERNAME: 'admin',
      ODOO_API_KEY: 'key',
    })
    expect(valid.valid).toBe(true)
    expect(valid.config?.url).toBe('https://odoo.example.com')
  })

  it('maps KrishiFleet entities cleanly to Odoo model shapes', () => {
    const partner = mapFarmerToOdooPartner({
      farmer_code: 'FRM-101',
      full_name: 'Ramesh Verma',
      mobile: '9876543210',
      district: 'Barabanki',
    })
    expect(partner.ref).toBe('FRM-101')
    expect(partner.customer_rank).toBe(1)

    const vehicle = mapEquipmentToOdooVehicle({
      equipment_code: 'EQ-01',
      name: 'John Deere 5310',
      serial_number: 'SN-9988',
      current_engine_hours: 412.5,
    })
    expect(vehicle.vin_sn).toBe('SN-9988')
    expect(vehicle.odometer).toBe(412.5)

    const move = mapInvoiceToOdooMove({
      invoice_number: 'INV-500',
      invoice_date: '2026-12-27',
      total_amount: 4500,
    })
    expect(move.move_type).toBe('out_invoice')
    expect(move.ref).toBe('INV-500')
  })

  it('distinguishes Razorpay NOT CONFIGURED, TEST MODE, and LIVE', () => {
    expect(getRazorpayMode({})).toBe('NOT CONFIGURED')
    expect(
      getRazorpayMode({ RAZORPAY_KEY_ID: 'rzp_test_abc', RAZORPAY_KEY_SECRET: 'sec' })
    ).toBe('TEST MODE')
    expect(
      getRazorpayMode({ RAZORPAY_KEY_ID: 'rzp_live_abc', RAZORPAY_KEY_SECRET: 'sec' })
    ).toBe('LIVE')
    expect(
      getRazorpayMode({ RAZORPAY_KEY_ID: 'rzp_test_placeholder', RAZORPAY_KEY_SECRET: 'sec' })
    ).toBe('NOT CONFIGURED')
  })
})
