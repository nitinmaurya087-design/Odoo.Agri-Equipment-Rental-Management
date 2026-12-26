import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { generateCode } from '@/lib/utils'

const payoutSchema = z.object({
  operator_id: z.string().uuid(),
  period_start: z.string().min(1),
  period_end: z.string().min(1),
  rate_type: z.enum(['hourly', 'per_job']),
  rate_amount: z.number().min(0),
  notes: z.string().optional().nullable(),
})

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = payoutSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
    }

    const data = parsed.data

    // Fetch completed jobs for this operator in the period
    const { data: jobs, error: jobErr } = await supabase
      .from('jobs')
      .select('id, operating_hours, job_date')
      .eq('operator_id', data.operator_id)
      .eq('status', 'completed')
      .gte('job_date', data.period_start)
      .lte('job_date', data.period_end)

    if (jobErr || !jobs || jobs.length === 0) {
      return NextResponse.json(
        { error: 'No completed jobs found for this operator in the selected date range.' },
        { status: 404 }
      )
    }

    // Filter out jobs already included in a previous payout (prevent double payout)
    const jobIds = jobs.map((j) => j.id)
    const { data: alreadyPaid } = await supabase
      .from('operator_payout_items')
      .select('job_id')
      .in('job_id', jobIds)

    const paidSet = new Set((alreadyPaid || []).map((x) => x.job_id))
    const unpaidJobs = jobs.filter((j) => !paidSet.has(j.id))

    if (unpaidJobs.length === 0) {
      return NextResponse.json(
        { error: 'All completed jobs in this period have already been included in a payout.' },
        { status: 409 }
      )
    }

    const totalHours = unpaidJobs.reduce((s, j) => s + Number(j.operating_hours || 0), 0)
    const payableAmount =
      data.rate_type === 'hourly'
        ? Math.round(totalHours * data.rate_amount * 100) / 100
        : Math.round(unpaidJobs.length * data.rate_amount * 100) / 100

    const { data: payout, error: insErr } = await supabase
      .from('operator_payouts')
      .insert({
        payout_code: generateCode('OPAY'),
        operator_id: data.operator_id,
        period_start: data.period_start,
        period_end: data.period_end,
        total_jobs: unpaidJobs.length,
        total_hours: totalHours,
        payable_amount: payableAmount,
        paid_amount: 0,
        balance_amount: payableAmount,
        status: 'pending',
        notes: data.notes || null,
        created_by: user.id,
      })
      .select()
      .single()

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 })
    }

    const items = unpaidJobs.map((j) => {
      const hrs = Number(j.operating_hours || 0)
      return {
        payout_id: payout.id,
        job_id: j.id,
        rate_type: data.rate_type,
        rate_applied: data.rate_amount,
        hours_worked: hrs,
        amount: data.rate_type === 'hourly' ? Math.round(hrs * data.rate_amount * 100) / 100 : data.rate_amount,
      }
    })

    await supabase.from('operator_payout_items').insert(items)

    return NextResponse.json({ data: payout }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
