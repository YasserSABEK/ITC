'use server';

import { cookies } from 'next/headers';
import { supabase } from '@/lib/supabase';
import { redirect } from 'next/navigation';

export async function loginAction(prevState: any, formData: FormData) {
  const phone = formData.get('phone') as string;
  const pin = formData.get('pin') as string;

  if (!phone || !pin) {
    return { error: 'يرجى إدخال رقم الهاتف والرمز السري.' };
  }

  // Find the user matching the simple phone and pin
  const { data: user, error } = await supabase
    .from('users')
    .select('id, role, full_name')
    .eq('phone_username', phone)
    .eq('pin_hash', pin)
    .single();

  if (error || !user) {
    return { error: 'بيانات الدخول غير صحيحة. يرجى المحاولة مرة أخرى.' };
  }

  // Set the user in a cookie for session persistence (MVP simplicity)
  const cookieStore = await cookies();
  cookieStore.set('itc_session', JSON.stringify({
    id: user.id,
    role: user.role,
    name: user.full_name
  }), { 
    httpOnly: true, 
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7 // 1 week
  });

  // Redirect based on role
  if (user.role === 'superadmin') {
    redirect('/admin');
  } else if (user.role === 'secretary') {
    redirect('/secretary');
  } else if (user.role === 'teacher') {
    redirect('/teacher');
  } else {
    redirect('/student');
  }
}

export async function logoutAction() {
  const { createClient } = await import('@/utils/supabase/server');
  const supabase = await createClient();
  await supabase.auth.signOut();

  const cookieStore = await cookies();
  cookieStore.delete('itc_session');
  redirect('/login');
}
