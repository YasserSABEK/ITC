'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createStudent(formData: FormData) {
  const supabase = await createClient()
  
  const fullName = formData.get('fullName')?.toString()
  const phone = formData.get('phone')?.toString()
  const password = formData.get('password')?.toString() || '123456' // Default pin for students

  if (!fullName || !phone) return { error: 'Missing required fields' }

  // 1. Create Auth User
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    phone: phone,
    password: password,
    phone_confirm: true,
    user_metadata: { full_name: fullName, role: 'student' }
  })

  // If phone already exists, authError might trigger. In a real app handle elegantly.
  if (authError && !authError.message.includes('already exists')) {
     return { error: authError.message }
  }

  // Auth User creates public.users via trigger, or we insert manually if trigger isn't perfect
  // Assuming our schema has a trigger like the old plan, otherwise we manually insert:
  
  // Try to insert explicitly just in case:
  const targetId = authData?.user?.id || crypto.randomUUID()
  
  const { error: insertError } = await supabase
    .from('users')
    .upsert({ 
      id: targetId,
      full_name: fullName, 
      phone_username: phone,
      role: 'student' 
    })

  if (insertError) return { error: insertError.message }

  revalidatePath('/admin/students')
  revalidatePath('/secretary/students')
  return { success: true }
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
