import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { useAuthSession } from '../../src/hooks/useAuthSession';
import { GlassCard } from '../../src/components/GlassCard';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import { EmptyState } from '../../src/components/EmptyState';
import { Calendar, Clock, MapPin, User, BookOpen } from 'lucide-react-native';

const DAYS_ARABIC: Record<number, string> = {
  0: 'السبت',
  1: 'الأحد',
  2: 'الاثنين',
  3: 'الثلاثاء',
  4: 'الأربعاء',
  5: 'الخميس',
  6: 'الجمعة',
};

interface SlotItem {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room_name: string;
  class_name: string;
  subject_name: string;
  teacher_name: string;
  class_color?: string | null;
}

export default function StudentTimetableScreen() {
  const { user } = useAuthSession();
  const userId = user?.id;
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch student's timetable slots
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['student_timetable', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data: scData, error: scError } = await supabaseClient
        .from('student_classes')
        .select(`
          class:classes (
            id,
            name,
            is_active,
            color,
            subject:subjects ( name ),
            teacher:users!classes_teacher_id_fkey ( full_name ),
            timetable_slots (
              id,
              day_of_week,
              start_time,
              end_time,
              room:rooms ( name )
            )
          )
        `)
        .eq('student_id', userId);

      if (scError) throw scError;
      return scData;
    },
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } catch (e) {
      console.error('Error refreshing timetable:', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}`;
    }
    return timeStr;
  };

  // Process data into flattened slots list
  const slots: SlotItem[] = [];
  if (data) {
    data.forEach((sc: any) => {
      const cls = sc.class;
      if (cls && cls.is_active) {
        const subjectName = cls.subject?.name || '';
        const teacherName = cls.teacher?.full_name || 'أستاذ غير معروف';
        const className = cls.name || '';
        
        if (Array.isArray(cls.timetable_slots)) {
          cls.timetable_slots.forEach((slot: any) => {
            slots.push({
              id: slot.id,
              day_of_week: slot.day_of_week,
              start_time: slot.start_time,
              end_time: slot.end_time,
              room_name: slot.room?.name || 'قاعة غير محددة',
              class_name: className,
              subject_name: subjectName,
              teacher_name: teacherName,
              class_color: cls.color,
            });
          });
        }
      }
    });
  }

  // Group slots by day_of_week
  const groupedSlots: Record<number, SlotItem[]> = {};
  slots.forEach((slot) => {
    if (!groupedSlots[slot.day_of_week]) {
      groupedSlots[slot.day_of_week] = [];
    }
    groupedSlots[slot.day_of_week].push(slot);
  });

  // Sort slots chronologically within each day
  Object.keys(groupedSlots).forEach((dayKey) => {
    const day = Number(dayKey);
    groupedSlots[day].sort((a, b) => a.start_time.localeCompare(b.start_time));
  });

  // Days sorted from 0 (Saturday) to 5 (Thursday) or 6 if present
  const sortedDayKeys = Object.keys(groupedSlots)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <SafeAreaView className="flex-1 bg-slate-950">
      <ScrollView
        className="flex-1 px-6 pt-4"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#2563eb"
          />
        }
      >
        {isLoading ? (
          <View className="gap-6 mt-4">
            <View className="gap-2">
              <LoadingSkeleton variant="text" width={100} height={20} />
              <LoadingSkeleton variant="rect" width="100%" height={90} />
            </View>
            <View className="gap-2">
              <LoadingSkeleton variant="text" width={100} height={20} />
              <LoadingSkeleton variant="rect" width="100%" height={90} />
              <LoadingSkeleton variant="rect" width="100%" height={90} />
            </View>
          </View>
        ) : error ? (
          <ErrorBanner
            message="فشل تحميل جدول الحصص الأسبوعي. يرجى التحقق من اتصال الشبكة وإعادة المحاولة."
            onRetry={refetch}
            className="mt-6"
          />
        ) : slots.length === 0 ? (
          <View className="mt-20">
            <EmptyState
              icon={Calendar}
              title="لا يوجد حصص مسجلة"
              description="أنت غير مسجل في أي فوج دراسي حالياً أو لم يتم تحديد جدول زمني لأفواجك بعد."
            />
          </View>
        ) : (
          <View className="pb-16 mt-2">
            {sortedDayKeys.map((dayOfWeek) => (
              <View key={dayOfWeek} className="mb-6 items-end">
                {/* Day Header */}
                <View className="flex-row items-center gap-2 mb-3 justify-end">
                  <Text className="text-slate-200 font-cairoBold text-base">
                    {DAYS_ARABIC[dayOfWeek]}
                  </Text>
                  <View className="w-1.5 h-6 bg-blue-600 rounded-full" />
                </View>

                {/* Slots for this Day */}
                <View className="w-full gap-3">
                  {groupedSlots[dayOfWeek].map((slot) => (
                    <GlassCard 
                      key={slot.id} 
                      intensity="medium" 
                      className="border-slate-800/80"
                      style={{ borderLeftWidth: 4, borderLeftColor: slot.class_color || '#2563eb' }}
                    >
                      <View className="flex-row-reverse items-center justify-between">
                        {/* Right: Subject & Class */}
                        <View className="items-end flex-1 pl-4">
                          <Text className="text-white font-cairoBold text-sm text-right leading-5">
                            {slot.class_name}
                          </Text>
                          <Text className="text-blue-400 font-cairo text-xs text-right mt-1">
                            {slot.subject_name}
                          </Text>
                          
                          {/* Teacher Name */}
                          <View className="flex-row items-center gap-1.5 justify-end mt-2">
                            <Text className="text-slate-400 font-cairo text-xs text-right">
                              {slot.teacher_name}
                            </Text>
                            <User size={12} className="text-slate-500" />
                          </View>
                        </View>

                        {/* Left: Time & Room Info */}
                        <View className="items-start border-r border-slate-800/80 pr-4 flex-none min-w-[120px]">
                          {/* Time */}
                          <View className="flex-row items-center gap-1.5 mb-1.5">
                            <Clock size={12} className="text-slate-400" />
                            <Text className="text-slate-300 font-sans text-xs font-semibold">
                              {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                            </Text>
                          </View>

                          {/* Room Name */}
                          <View className="flex-row items-center gap-1.5">
                            <MapPin size={12} className="text-slate-400" />
                            <Text className="text-slate-400 font-cairo text-xs leading-4">
                              {slot.room_name}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </GlassCard>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

