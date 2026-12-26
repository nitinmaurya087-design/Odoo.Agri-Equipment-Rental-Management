import { describe, expect, it } from 'vitest'
import { readJsonBody } from '../api/parse-json'

describe('readJsonBody helper', () => {
  it('parses valid JSON payloads cleanly', async () => {
    const req = new Request('http://localhost:3000/api/farmers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ full_name: 'Test Farmer' }),
    })
    const res = await readJsonBody(req)
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.data).toEqual({ full_name: 'Test Farmer' })
    }
  })

  it('returns HTTP 400 Invalid JSON payload on malformed JSON instead of throwing', async () => {
    const req = new Request('http://localhost:3000/api/farmers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad-json',
    })
    const res = await readJsonBody(req)
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.errorResponse.status).toBe(400)
      const json = (await res.errorResponse.json()) as { error: string }
      expect(json.error).toBe('Invalid JSON payload.')
    }
  })
})
