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

  // Create a new 8-session block
  const { data, error } = await supabase
    .from('student_subscriptions')
    .insert([{
      student_id: studentId,
      class_id: classId,
      amount_paid: amountPaid,
      sessions_remaining: 8,
      status: 'active'
    }])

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
