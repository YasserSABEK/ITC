'use server';

import { supabase } from '@/lib/supabase';
import { revalidatePath } from 'next/cache';

export async function toggleTeacherPaidStatus(attendanceId: string, currentStatus: boolean) {
  const { error } = await supabase
    .from('attendance')
    .update({ teacher_paid_status: !currentStatus })
    .eq('id', attendanceId);

  if (error) {
    console.error('Error toggling paid status', error);
    return { error: 'Failed to update status' };
  }

  revalidatePath('/admin');
  return { success: true };
}
