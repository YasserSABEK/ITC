'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

// Teacher Burn-down
export async function markAttendance(studentId: string, classId: string, isPresent: boolean) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('attendance_logs')
    .insert([{
      student_id: studentId,
      class_id: classId,
      is_present: isPresent
    }])

  if (error) return { error: error.message }

  revalidatePath('/teacher/attendance')
  revalidatePath('/secretary/attendance')
  revalidatePath('/admin/teacher-payouts')
  revalidatePath('/admin')
  return { success: true }
}

export async function fetchClassRoster(classId: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('student_classes')
    .select('student_id, users!student_id(full_name, phone)')
    .eq('class_id', classId)

  if (error) throw new Error(error.message)
  return data
}
