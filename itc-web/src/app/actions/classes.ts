'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function fetchSubjects() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('subjects').select('id, name').order('name')
  if (error) throw new Error(error.message)
  return data || []
}

export async function createClass(formData: FormData) {
  const supabase = await createClient()
  
  const subjectId = formData.get('subject')?.toString()
  const levelGroup = formData.get('levelGroup')?.toString()
  const teacherId = formData.get('teacherId')?.toString()
  const roomId = formData.get('roomId')?.toString()
  
  const schedulesStr = formData.get('schedules')?.toString()
  let schedules: any[] = []
  if (schedulesStr) {
    try { schedules = JSON.parse(schedulesStr) } catch(e) {}
  }

  if (!subjectId || !levelGroup || !teacherId) return { error: 'الرجاء ملء جميع الحقول المطلوبة' }

  // Fetch subject name dynamically for naming
  const { data: subjectData } = await supabase.from('subjects').select('name').eq('id', subjectId).single()
  const subjectName = subjectData?.name || 'مادة'

  const { data: insertedClass, error: insertError } = await supabase
    .from('classes')
    .insert([{
      name: `${subjectName} - ${levelGroup}`,
      subject_id: subjectId,
      teacher_id: teacherId,
      price_per_8_sessions: 2500,
      teacher_pay_per_student: 1000
    }])
    .select()
    .single()

  if (insertError) return { error: insertError.message }

  // Insert schedules into timetable_slots
  if (insertedClass && schedules.length > 0) {
    const slots = schedules.map((sch: any) => ({
      class_id: insertedClass.id,
      room_id: (roomId && roomId !== '') ? roomId : null,
      day_of_week: sch.dayOfWeek,
      start_time: sch.startTime,
      end_time: sch.endTime
    }))
    const { error: slotsError } = await supabase.from('timetable_slots').insert(slots)
    if (slotsError) {
      console.error('Error inserting timetable slots:', slotsError.message)
    }
  }

  revalidatePath('/admin/classes')
  revalidatePath('/admin/timetable')
  revalidatePath('/secretary/timetable')
  return { success: true }
}

export async function updateClass(formData: FormData) {
  const supabase = await createClient()
  
  const classId = formData.get('classId')?.toString()
  const subjectId = formData.get('subject')?.toString()
  const levelGroup = formData.get('levelGroup')?.toString()
  const teacherId = formData.get('teacherId')?.toString()
  const roomId = formData.get('roomId')?.toString()
  
  const schedulesStr = formData.get('schedules')?.toString()
  let schedules: any[] = []
  if (schedulesStr) {
    try { schedules = JSON.parse(schedulesStr) } catch(e) {}
  }

  if (!classId || !subjectId || !levelGroup || !teacherId) return { error: 'الرجاء ملء جميع الحقول المطلوبة' }

  // Fetch subject name dynamically for naming
  const { data: subjectData } = await supabase.from('subjects').select('name').eq('id', subjectId).single()
  const subjectName = subjectData?.name || 'مادة'

  const { error: updateError } = await supabase
    .from('classes')
    .update({
      name: `${subjectName} - ${levelGroup}`,
      subject_id: subjectId,
      teacher_id: teacherId
    })
    .eq('id', classId)

  if (updateError) return { error: updateError.message }

  // Sync schedules: delete old slots and insert new ones
  await supabase.from('timetable_slots').delete().eq('class_id', classId)

  if (schedules.length > 0) {
    const slots = schedules.map((sch: any) => ({
      class_id: classId,
      room_id: (roomId && roomId !== '') ? roomId : null,
      day_of_week: sch.dayOfWeek,
      start_time: sch.startTime,
      end_time: sch.endTime
    }))
    const { error: slotsError } = await supabase.from('timetable_slots').insert(slots)
    if (slotsError) {
      console.error('Error inserting timetable slots during update:', slotsError.message)
    }
  }

  revalidatePath('/admin/classes')
  revalidatePath('/admin/timetable')
  revalidatePath('/secretary/timetable')
  return { success: true }
}

export async function deleteClass(classId: string) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('classes')
    .delete()
    .eq('id', classId)

  if (error) {
    if (error.code === '23503') { // Postgres foreign key violation
      return { error: 'لا يمكن حذف هذا الفوج لارتباطه بطلاب أو حصص سابقة. يرجى حذف ارتباطاته أولاً.' }
    }
    return { error: error.message }
  }

  revalidatePath('/admin/classes')
  revalidatePath('/admin/timetable')
  revalidatePath('/secretary/timetable')
  return { success: true }
}

export async function fetchClassesWithTeacher() {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('classes')
    .select(`
      id, name, teacher_id, subject_id, price_per_8_sessions, teacher_pay_per_student, is_active, created_at, color,
      users:teacher_id ( full_name ),
      subjects:subject_id ( name ),
      timetable_slots (
        id,
        room_id,
        day_of_week,
        start_time,
        end_time,
        rooms:room_id ( name )
      )
    `)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)

  // Shape response for backwards compatibility in existing frontend pages
  return (data || []).map((cls: any) => {
    const firstSlot = cls.timetable_slots?.[0] || {}
    const schedules = (cls.timetable_slots || []).map((slot: any) => ({
      dayOfWeek: slot.day_of_week,
      startTime: slot.start_time,
      endTime: slot.end_time,
      roomId: slot.room_id
    }))

    const nameParts = cls.name?.split(' - ') || []
    const levelGroupFromClass = nameParts.length > 1 ? nameParts.slice(1).join(' - ') : ''

    return {
      ...cls,
      subject: cls.subjects?.name || 'غير محدد',
      level_group: levelGroupFromClass,
      room_id: firstSlot.room_id || null,
      day_of_week: firstSlot.day_of_week !== undefined ? firstSlot.day_of_week : null,
      start_time: firstSlot.start_time || null,
      end_time: firstSlot.end_time || null,
      rooms: firstSlot.rooms || null,
      schedules: schedules
    }
  })
}

export async function fetchRooms() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('rooms').select('id, name').order('name')
  if (error) throw new Error(error.message)
  return data || []
}

export async function fetchClassAttendees(classId: string) {
  const supabase = await createClient()
  
  // Fetch subscriptions for this class
  const { data, error } = await supabase
    .from('student_subscriptions')
    .select(`
      id, sessions_remaining, status, amount_paid, created_at,
      users:student_id ( id, full_name, phone )
    `)
    .eq('class_id', classId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data || []
}
