'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

// Admin/Mother Vault
export async function fetchPendingPayouts() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('teacher_payouts')
    .select('*, users!teacher_id(full_name), student!student_id(full_name), classes!class_id(level_group)')
    .eq('is_paid_by_mother', false)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data || []
}

// The Yellow Highlighter
export async function highlightPayoutPaid(payoutId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('teacher_payouts')
    .update({ 
      is_paid_by_mother: true,
      paid_at: new Date().toISOString()
    })
    .eq('id', payoutId)

  if (error) return { error: error.message }

  revalidatePath('/admin/teacher-payouts')
  revalidatePath('/admin')
  return { success: true }
}
