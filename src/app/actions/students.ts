'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createStudent(formData: FormData) {
  const supabase = await createClient()
  
  const fullName = formData.get('fullName')?.toString()
  const phone = formData.get('phone')?.toString()
  const password = formData.get('password')?.toString() || Math.floor(100000 + Math.random() * 900000).toString()

  if (!fullName || !phone) return { error: 'Missing required fields' }

  // 1. Create User using RPC to bypass Admin Service Role Key requirement
  const { data: newUserId, error: rpcError } = await supabase.rpc('create_new_user', {
    p_phone: phone,
    p_pin: password,
    p_full_name: fullName,
    p_role: 'student'
  });

  if (rpcError) {
    if (rpcError.message.includes('unique constraint') || rpcError.message.includes('already exists')) {
       return { error: 'رقم الهاتف موجود مسبقاً' }; // Phone already exists
    }
    return { error: rpcError.message }
  }

  // 2. Assign to class if selected
  const classId = formData.get('classId')?.toString()
  if (classId && newUserId) {
    const { error: subError } = await supabase
      .from('student_subscriptions')
      .insert([{
        student_id: newUserId,
        class_id: classId,
        amount_paid: 0,
        sessions_remaining: 0, // Unpaid/0 sessions so it flags for renewal but adds them to roster
        status: 'active'
      }])
    
    if (subError) {
      console.error("Failed to assign class during registration:", subError)
      // We still return success since the student was created
    }
  }

  revalidatePath('/admin/students')
  revalidatePath('/secretary/students')
  return { success: true, pin: password, phone, fullName }
}

export async function fetchStudents() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('users')
    .select('id, full_name, phone_username, created_at')
    .eq('role', 'student')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data
}

export async function fetchStudentsDirectory() {
  const supabase = await createClient()
  
  // Fetch all students
  const { data: students, error: studentError } = await supabase
    .from('users')
    .select('id, full_name, phone_username, created_at')
    .eq('role', 'student')
    .order('created_at', { ascending: false })

  if (studentError) throw new Error(studentError.message)

  // Fetch all subscriptions with classes
  const { data: subscriptions, error: subError } = await supabase
    .from('student_subscriptions')
    .select(`
      id,
      student_id,
      sessions_remaining,
      status,
      class_id,
      classes (
        id,
        subject,
        level_group,
        users:teacher_id ( full_name )
      )
    `)

  if (subError) throw new Error(subError.message)

  // Group subscriptions by student
  const subMap: Record<string, any[]> = {}
  if (subscriptions) {
    for (const sub of subscriptions) {
      if (!subMap[sub.student_id]) {
        subMap[sub.student_id] = []
      }
      const cls = sub.classes as any
      const clsObj = Array.isArray(cls) ? cls[0] : cls
      subMap[sub.student_id].push({
        id: sub.id,
        sessions_remaining: sub.sessions_remaining,
        status: sub.status,
        class_name: clsObj ? `${clsObj.subject} - ${clsObj.level_group}` : 'غير محدد',
        teacher_name: clsObj?.users?.full_name || 'مجهول'
      })
    }
  }

  // Combine student with their subscriptions
  const directory = (students || []).map(student => ({
    id: student.id,
    fullName: student.full_name,
    phone: student.phone_username,
    createdAt: student.created_at,
    subscriptions: subMap[student.id] || []
  }))

  return directory
}
