import { NextResponse } from 'next/server'
import { z } from 'zod'
import { query } from '@/lib/db'

const inquirySchema = z.object({
  full_name: z.string().min(2),
  mobile: z.string().min(8),
  village: z.string().optional(),
  equipment_interest: z.string().optional(),
  message: z.string().optional(),
})

export async function POST(request: Request) {
  try {
    const parsed = inquirySchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please fill in your name and mobile number.' }, { status: 400 })
    }
    const { full_name, mobile, village, equipment_interest, message } = parsed.data
    await query(
      `INSERT INTO public_inquiries (full_name, mobile, village, equipment_interest, message) VALUES ($1,$2,$3,$4,$5)`,
      [full_name, mobile, village || null, equipment_interest || null, message || null]
    )
    return NextResponse.json({ success: true }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to submit inquiry' }, { status: 500 })
  }
}
