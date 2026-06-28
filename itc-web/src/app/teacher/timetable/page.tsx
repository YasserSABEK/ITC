'use client'

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { Calendar, Loader2 } from "lucide-react";
import TimetableClient from "@/app/admin/timetable/components/TimetableClient";

export default function TeacherTimetablePage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<any[]>([]);

  useEffect(() => {
    async function loadTeacherTimetable() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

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
        .eq('teacher_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Error loading teacher timetable:", error.message);
        setLoading(false);
        return;
      }

      // Shape response for compatibility with TimetableClient
      const formattedClasses = (data || []).map((cls: any) => {
        const firstSlot = cls.timetable_slots?.[0] || {};
        const schedules = (cls.timetable_slots || []).map((slot: any) => ({
          dayOfWeek: slot.day_of_week,
          startTime: slot.start_time,
          endTime: slot.end_time,
          roomId: slot.room_id
        }));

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
        };
      });

      setClasses(formattedClasses);
      setLoading(false);
    }

    loadTeacherTimetable();
  }, []);

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 pb-24" dir="rtl">
      {/* Header */}
      <header className="flex flex-col gap-1 mt-2 px-1">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
          <Calendar className="text-success" size={24} />
          برنامجي الأسبوعي
        </h1>
        <p className="text-muted text-xs sm:text-sm border-r-2 border-success pr-3 mt-1">
          عرض جدول الحصص الأسبوعي الخاص بك وتفاصيل القاعات والتوقيت.
        </p>
      </header>

      {loading ? (
        <div className="flex items-center justify-center p-12 text-muted">
          <Loader2 className="animate-spin ml-2 text-success" size={24} />
          <span>جاري تحميل جدول الحصص...</span>
        </div>
      ) : classes.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-3xl p-8 text-center text-muted shadow-sm">
          <Calendar size={48} className="mx-auto mb-3 opacity-30 text-success" />
          <p className="font-semibold text-foreground">لا توجد حصص مجدولة لك حالياً</p>
        </div>
      ) : (
        <TimetableClient classes={classes} />
      )}
    </div>
  );
}
