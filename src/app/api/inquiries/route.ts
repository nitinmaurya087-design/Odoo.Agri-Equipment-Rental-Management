import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const inquirySchema = z.object({
  full_name: z.string().min(2),
  mobile: z.string().min(8),
  village: z.string().optional(),
  equipment_interest: z.string().optional(),
  message: z.string().optional(),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = inquirySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please fill in your name and mobile number.' }, { status: 400 })
    }

    const supabase = await createClient()
    const { error } = await supabase.from('public_inquiries').insert(parsed.data)
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to submit inquiry' }, { status: 500 })
  }
}
