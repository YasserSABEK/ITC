'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

// Teacher Burn-down
export async function markAttendance(studentId: string, classId: string, status: 'present' | 'absent') {
  const supabase = await createClient()

  // This simple insert will trigger our powerful "on_attendance_taken" PostgreSQL function
  // which will find the active subscription and subtract 1 session automatically.
  const { error } = await supabase
    .from('attendance_logs')
    .insert([{
      student_id: studentId,
      class_id: classId,
      status: status
    }])

  if (error) return { error: error.message }

  // Revalidate portals affected
  revalidatePath('/teacher/attendance')
  revalidatePath('/secretary/attendance')
  revalidatePath('/admin/teacher-payouts')
  revalidatePath('/admin')
  return { success: true }
}

export async function fetchClassRoster(classId: string) {
  const supabase = await createClient()
  
  // Gets students enrolled in this class
  const { data, error } = await supabase
    .from('student_enrollments')
    .select('student_id, users!student_id(full_name, phone_username)')
    .eq('class_id', classId)

  if (error) throw new Error(error.message)
  return data
}
