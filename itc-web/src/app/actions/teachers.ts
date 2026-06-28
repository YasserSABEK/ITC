'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createTeacher(formData: FormData) {
  const supabase = await createClient()
  
  const fullName = formData.get('fullName')?.toString()
  const phone = formData.get('phone')?.toString()
  const password = formData.get('password')?.toString() || '123456' 

  if (!fullName || !phone) return { error: 'الرجاء ملء جميع الحقول المطلوبة' }

  // Create User using RPC to bypass Admin Auth login side-effects
  const { error: rpcError } = await supabase.rpc('create_new_user', {
    p_phone: phone,
    p_pin: password,
    p_full_name: fullName,
    p_role: 'teacher'
  });

  if (rpcError) {
    if (rpcError.message.includes('unique constraint') || rpcError.message.includes('already exists')) {
       return { error: 'رقم الهاتف موجود مسبقاً' }; // Phone already exists
    }
    return { error: rpcError.message }
  }

  revalidatePath('/admin/teachers')
  return { success: true }
}

export async function fetchTeachers() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('users')
    .select('id, full_name, phone, created_at')
    .eq('role', 'teacher')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data
}
