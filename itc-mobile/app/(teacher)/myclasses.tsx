import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { useAuthSession } from '../../src/hooks/useAuthSession';
import { GlassCard } from '../../src/components/GlassCard';
import { StatusBadge } from '../../src/components/StatusBadge';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { BookOpen, Calendar, Clock, MapPin, Users, ChevronLeft } from 'lucide-react-native';

interface ClassItem {
  id: string;
  name: string;
  price_per_8_sessions: number;
  color: string | null;
  subject?: { name: string } | null;
  studentCount?: number;
}

interface TimetableSlot {
  id: string;
  class_id: string;
  room_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room?: { name: string } | null;
  class?: {
    name: string;
    subject?: { name: string } | null;
  } | null;
}

const DAYS = [
  { id: 0, name: 'السبت' },
  { id: 1, name: 'الأحد' },
  { id: 2, name: 'الإثنين' },
  { id: 3, name: 'الثلاثاء' },
  { id: 4, name: 'الأربعاء' },
  { id: 5, name: 'الخميس' },
  { id: 6, name: 'الجمعة' },
];

export default function MyClassesScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const teacherId = user?.id;

  const [activeTab, setActiveTab] = useState<'classes' | 'timetable'>('classes');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch Classes
  const {
    data: classes = [],
    isLoading: isLoadingClasses,
    error: errorClasses,
    refetch: refetchClasses,
  } = useQuery<ClassItem[]>({
    queryKey: ['teacher_classes', teacherId],
    enabled: !!teacherId,
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('classes')
        .select('*, subject:subjects(name)')
        .eq('teacher_id', teacherId)
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throw error;
      const classList = data as ClassItem[];

      if (classList.length === 0) return [];

      // Fetch enrollment counts
      const classIds = classList.map((c) => c.id);
      const { data: enrollData, error: enrollError } = await supabaseClient
        .from('student_classes')
        .select('class_id')
        .in('class_id', classIds);

      if (enrollError) throw enrollError;

      // Count occurrences of each class_id
      const counts: Record<string, number> = {};
      enrollData?.forEach((row) => {
        counts[row.class_id] = (counts[row.class_id] || 0) + 1;
      });

      return classList.map((c) => ({
        ...c,
        studentCount: counts[c.id] || 0,
      }));
    },
  });

  // Fetch Timetable Slots
  const {
    data: slots = [],
    isLoading: isLoadingSlots,
    error: errorSlots,
    refetch: refetchSlots,
  } = useQuery<TimetableSlot[]>({
    queryKey: ['teacher_timetable', teacherId],
    enabled: !!teacherId && classes.length > 0,
    queryFn: async () => {
      const classIds = classes.map((c) => c.id);
      const { data, error } = await supabaseClient
        .from('timetable_slots')
        .select('*, room:rooms(name), class:classes(name, subject:subjects(name))')
        .in('class_id', classIds)
        .order('day_of_week', { ascending: true })
        .order('start_time', { ascending: true });

      if (error) throw error;
      return data as TimetableSlot[];
    },
  });

  useFocusEffect(
    React.useCallback(() => {
      refetchClasses();
      refetchSlots();
    }, [refetchClasses, refetchSlots])
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refetchClasses(), refetchSlots()]);
    } catch (e) {
      console.error(e);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Group timetable slots by day
  const slotsByDay: Record<number, TimetableSlot[]> = {};
  slots.forEach((slot) => {
    if (!slotsByDay[slot.day_of_week]) {
      slotsByDay[slot.day_of_week] = [];
    }
    slotsByDay[slot.day_of_week].push(slot);
  });

  const formatTime = (timeStr: string) => {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    return `${parts[0]}:${parts[1]}`;
  };

  const handleClassPress = (classId: string) => {
    router.push({
      pathname: '/(teacher)/attendance',
      params: { classId },
    });
  };

  const renderClassItem = ({ item }: { item: ClassItem }) => (
    <Pressable onPress={() => handleClassPress(item.id)} className="active:opacity-90 mb-4">
      <GlassCard intensity="medium" className="border border-slate-800/80">
        <View className="flex-row items-center justify-between">
          <ChevronLeft size={20} color="#94a3b8" />
          <View className="items-end flex-1 pr-4">
            <View className="flex-row items-center gap-2 mb-1 justify-end">
              <StatusBadge status="success" label="نشط" />
              <Text className="text-white font-cairoBold text-base text-right flex-1">
                {item.name}
              </Text>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: item.color || '#ea580c',
                }}
              />
            </View>
            <Text className="text-slate-400 font-cairo text-sm mb-2 text-right">
              {item.subject?.name || 'بدون مادة'}
            </Text>
            <View className="flex-row gap-4 justify-end items-center">
              <View className="flex-row items-center gap-1.5 justify-end">
                <Text className="text-slate-300 font-cairo text-xs">
                  {item.studentCount || 0} طالب
                </Text>
                <Users size={14} color="#64748b" />
              </View>
            </View>
          </View>
        </View>
      </GlassCard>
    </Pressable>
  );

  const renderTimetableSection = () => {
    if (isLoadingSlots && classes.length > 0) {
      return (
        <View className="gap-4">
          <LoadingSkeleton variant="text" width="100%" height={80} />
          <LoadingSkeleton variant="text" width="100%" height={80} />
        </View>
      );
    }

    if (errorSlots) {
      return <ErrorBanner message="فشل تحميل جدول الحصص." onRetry={refetchSlots} />;
    }

    const activeDays = DAYS.filter((day) => slotsByDay[day.id] && slotsByDay[day.id].length > 0);

    if (activeDays.length === 0) {
      return (
        <View className="flex-1 justify-center items-center py-12">
          <Calendar size={48} color="#64748b" className="mb-4" />
          <Text className="text-slate-400 font-cairoBold text-lg text-center">لا توجد حصص مجدولة</Text>
          <Text className="text-slate-500 font-cairo text-sm text-center mt-1">
            لم يتم إضافة حصص لجدولك الأسبوعي بعد.
          </Text>
        </View>
      );
    }

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor="#ea580c" />
        }
      >
        {activeDays.map((day) => (
          <View key={day.id} className="mb-6">
            {/* Day Header */}
            <View className="flex-row justify-end items-center mb-3">
              <Text className="text-slate-200 font-cairoBold text-base text-right mr-2">{day.name}</Text>
              <View className="w-1.5 h-6 bg-orange-600 rounded-full" />
            </View>

            {/* Slots Cards */}
            {slotsByDay[day.id].map((slot) => (
              <Pressable
                key={slot.id}
                onPress={() => handleClassPress(slot.class_id)}
                className="active:opacity-90 mb-3"
              >
                <GlassCard intensity="medium" className="border border-slate-800/80 p-4">
                  <View className="flex-row-reverse items-center justify-between">
                    {/* Right side: Class & Subject */}
                    <View className="items-end flex-1 pl-4">
                      <Text className="text-white font-cairoBold text-sm text-right leading-5" numberOfLines={1}>
                        {slot.class?.name || 'صف غير معروف'}
                      </Text>
                      <Text className="text-slate-400 font-cairo text-xs text-right mt-1" numberOfLines={1}>
                        {slot.class?.subject?.name || 'بدون مادة'}
                      </Text>
                    </View>

                    {/* Left side: Time & Room Info */}
                    <View className="items-start border-r border-slate-800/80 pr-4 flex-none min-w-[130px]">
                      {/* Time */}
                      <View className="flex-row items-center gap-1.5 mb-1.5">
                        <Clock size={12} color="#ea580c" />
                        <Text className="text-orange-500 font-interBold text-[11px]">
                          {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                        </Text>
                      </View>

                      {/* Room Name */}
                      {slot.room?.name ? (
                        <View className="flex-row items-center gap-1.5">
                          <MapPin size={12} color="#94a3b8" />
                          <Text className="text-slate-300 font-cairo text-xs leading-4" numberOfLines={1}>
                            {slot.room.name}
                          </Text>
                        </View>
                      ) : (
                        <View className="flex-row items-center gap-1.5">
                          <MapPin size={12} color="#475569" />
                          <Text className="text-slate-500 font-cairo text-xs leading-4">
                            غير محددة
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </GlassCard>
              </Pressable>
            ))}
          </View>
        ))}
        <View style={{ height: 100 }} />
      </ScrollView>
    );
  };

  return (
    <View className="flex-1 bg-slate-950 px-6 pt-6">
      {/* Offline Alert Banner */}
      <OfflineBanner />

      {/* Greeting Header */}
      <View className="mb-6 items-end">
        <Text className="text-slate-400 font-cairo text-xs">أهلاً بك مجدداً</Text>
        <Text className="text-white font-cairoBold text-2xl mt-0.5">أستاذي الفاضل</Text>
      </View>

      {/* Tabs Segmented Control */}
      <View className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-1.5 mb-6">
        <Pressable
          onPress={() => setActiveTab('timetable')}
          className={`flex-1 py-2.5 rounded-lg justify-center items-center ${
            activeTab === 'timetable' ? 'bg-orange-600' : 'bg-transparent'
          }`}
        >
          <Text
            className={`font-cairoBold text-xs ${
              activeTab === 'timetable' ? 'text-white' : 'text-slate-400'
            }`}
          >
            جدول الحصص
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('classes')}
          className={`flex-1 py-2.5 rounded-lg justify-center items-center ${
            activeTab === 'classes' ? 'bg-orange-600' : 'bg-transparent'
          }`}
        >
          <Text
            className={`font-cairoBold text-xs ${
              activeTab === 'classes' ? 'text-white' : 'text-slate-400'
            }`}
          >
            أفواجي
          </Text>
        </Pressable>
      </View>

      {/* Tabs Content */}
      {activeTab === 'classes' ? (
        isLoadingClasses ? (
          <View className="flex-1 gap-4">
            <LoadingSkeleton variant="text" width="100%" height={80} />
            <LoadingSkeleton variant="text" width="100%" height={80} />
          </View>
        ) : errorClasses ? (
          <ErrorBanner message="فشل تحميل قائمة الأفواج الدراسية." onRetry={refetchClasses} className="my-auto" />
        ) : classes.length === 0 ? (
          <View className="flex-1 justify-center items-center">
            <BookOpen size={48} color="#64748b" className="mb-4" />
            <Text className="text-slate-400 font-cairoBold text-lg text-center">لا توجد أفواج مسجلة</Text>
            <Text className="text-slate-500 font-cairo text-sm text-center mt-1">
              يرجى مراجعة إدارة المدرسة لتعيين أفواجك الدراسية.
            </Text>
          </View>
        ) : (
          <FlatList
            data={classes}
            keyExtractor={(item) => item.id}
            renderItem={renderClassItem}
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor="#ea580c" />
            }
          />
        )
      ) : (
        renderTimetableSection()
      )}
    </View>
  );
}
