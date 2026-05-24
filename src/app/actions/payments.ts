'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

// Secretary Inflow
export async function createStudentSubscription(formData: FormData) {
  const supabase = await createClient()
  
  const studentId = formData.get('studentId')?.toString()
  const classId = formData.get('classId')?.toString()
  const amountPaid = parseFloat(formData.get('amountPaid')?.toString() || '0')

  if (!studentId || !classId || amountPaid <= 0) {
    return { error: 'Missing required valid fields' }
  }

  // Create a new 8-session block using the secure record_cash_payment RPC
  const { data, error } = await supabase.rpc('record_cash_payment', {
    p_student_id: studentId,
    p_class_id: classId,
    p_amount_paid: amountPaid
  })

  if (error) return { error: error.message }

  revalidatePath('/secretary/payments')
  revalidatePath('/admin/payments')
  revalidatePath('/admin')
  return { success: true }
}

export async function fetchDailyInflow() {
  const supabase = await createClient()
  const today = new Date().toISOString().split('T')[0] // 'YYYY-MM-DD'

  const { data, error } = await supabase
    .from('student_subscriptions')
    .select('*, users!student_id(full_name), classes!class_id(level_group)')
    .gte('created_at', `${today}T00:00:00.000Z`)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data || []
}

export async function fetchRecentSubscriptions() {
  const supabase = await createClient()
  const today = new Date().toISOString().split('T')[0]
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()

  // Recent Subscriptions (Today)
  const { data: todaySubs } = await supabase
    .from('student_subscriptions')
    .select('id, amount_paid, created_at, student_id, class_id, sessions_remaining, status')
    .gte('created_at', `${today}T00:00:00.000Z`)
    .order('created_at', { ascending: false })

  const enriched = []
  if (todaySubs) {
    for (const sub of todaySubs) {
      const { data: student } = await supabase.from('users').select('full_name').eq('id', sub.student_id).single()
      const { data: cls } = await supabase.from('classes').select('level_group, subject').eq('id', sub.class_id).single()
      enriched.push({
        id: sub.id,
        amount_paid: sub.amount_paid,
        created_at: sub.created_at,
        sessions_remaining: sub.sessions_remaining,
        status: sub.status,
        student_name: student?.full_name || 'مجهول',
        class_name: cls ? `${cls.subject} - ${cls.level_group}` : 'غير محدد'
      })
    }
  }

  // Monthly total
  const { data: monthSubs } = await supabase
    .from('student_subscriptions')
    .select('amount_paid')
    .gte('created_at', monthStart)
  
  const monthlyTotal = monthSubs?.reduce((sum, s) => sum + Number(s.amount_paid), 0) || 0
  const dailyTotal = enriched.reduce((sum, s) => sum + Number(s.amount_paid), 0)

  return { subscriptions: enriched, dailyTotal, monthlyTotal }
}

export async function searchStudents(query: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('users')
    .select('id, full_name, phone_username')
    .eq('role', 'student')
    .ilike('full_name', `%${query}%`)
    .limit(5)
  return data || []
}

export async function fetchActiveClasses() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('classes')
    .select(`
      id, subject, level_group, day_of_week, start_time, end_time,
      users:teacher_id ( full_name )
    `)
    .order('created_at', { ascending: false })
  
  return (data || []).map((c: any) => ({
    id: c.id,
    subject: c.subject,
    level_group: c.level_group,
    day_of_week: c.day_of_week,
    start_time: c.start_time,
    end_time: c.end_time,
    teacher_name: c.users?.full_name || 'مجهول'
  }))
}

export async function fetchPreviousClasses(studentId: string) {
  const supabase = await createClient()
  const { data: previousSubs } = await supabase
    .from('student_subscriptions')
    .select('class_id')
    .eq('student_id', studentId)

  if (!previousSubs || previousSubs.length === 0) return []

  const classIds = [...new Set(previousSubs.map(s => s.class_id))]
  const { data: classesData } = await supabase
    .from('classes')
    .select(`id, subject, level_group, day_of_week, start_time, end_time, users:teacher_id(full_name)`)
    .in('id', classIds)

  return (classesData || []).map((c: any) => ({
    id: c.id,
    subject: c.subject,
    level_group: c.level_group,
    day_of_week: c.day_of_week,
    start_time: c.start_time,
    end_time: c.end_time,
    teacher_name: c.users?.full_name || 'مجهول'
  }))
}
