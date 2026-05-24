import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { useRouter, useFocusEffect, useSegments } from 'expo-router';
import { GlassCard } from '../../src/components/GlassCard';
import { EmptyState } from '../../src/components/EmptyState';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import {
  Calendar,
  AlertTriangle,
  CreditCard,
  ChevronLeft,
  DoorOpen,
  Clock,
  User,
  Users,
  BookOpen,
} from 'lucide-react-native';

interface RoomItem {
  id: string;
  name: string;
  capacity: number;
}

interface TimetableSlot {
  id: string;
  room_id: string;
  start_time: string;
  end_time: string;
  class?: {
    name: string;
    color?: string | null;
    teacher?: { full_name: string } | null;
    subject?: { name: string } | null;
  } | null;
}

interface RenewalItem {
  student_id: string;
  student: {
    id: string;
    full_name: string;
    phone: string;
  };
  class_id: string;
  class: {
    id: string;
    name: string;
    price_per_8_sessions: number;
    subject?: { name: string } | null;
  };
}

export default function SubscriptionsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'timetable' | 'renewals'>('timetable');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const safeFormatDate = (dateOrStr: Date | string) => {
    if (!dateOrStr) return '';
    const date = typeof dateOrStr === 'string' ? new Date(dateOrStr) : dateOrStr;
    const algeriaTime = new Date(date.getTime() + 1 * 60 * 60 * 1000);
    const day = algeriaTime.getUTCDate();
    const year = algeriaTime.getUTCFullYear();
    const monthsArabic = [
      'جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان',
      'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];
    const month = monthsArabic[algeriaTime.getUTCMonth()];
    return `${day} ${month} ${year}`;
  };

  // Translate JS getDay() (0: Sunday, 1: Monday... 6: Saturday) to DB day_of_week index (0: Saturday, 1: Sunday... 6: Friday)
  const todayDayOfWeek = (new Date().getDay() + 1) % 7;

  // Arabic day names mapping aligned with DB indices (0: السبت, 1: الأحد, 2: الإثنين, etc.)
  const arabicDayNames = [
    'السبت',
    'الأحد',
    'الإثنين',
    'الثلاثاء',
    'الأربعاء',
    'الخميس',
    'الجمعة',
  ];

  // Fetch Rooms
  const {
    data: rooms = [],
    isLoading: isLoadingRooms,
    error: errorRooms,
    refetch: refetchRooms,
  } = useQuery<RoomItem[]>({
    queryKey: ['rooms'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('rooms')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data as RoomItem[];
    },
  });

  // Fetch today's Timetable slots
  const {
    data: todaySlots = [],
    isLoading: isLoadingSlots,
    error: errorSlots,
    refetch: refetchSlots,
  } = useQuery<TimetableSlot[]>({
    queryKey: ['today_timetable_slots', todayDayOfWeek],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('timetable_slots')
        .select('*, class:classes(name, color, teacher:users!classes_teacher_id_fkey(full_name), subject:subjects(name))')
        .eq('day_of_week', todayDayOfWeek)
        .order('start_time', { ascending: true });

      if (error) throw error;
      return data as any[];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes stale time
  });

  // Fetch renewals needed: enrolled students without active subscriptions
  const {
    data: renewals = [],
    isLoading: isLoadingRenewals,
    error: errorRenewals,
    refetch: refetchRenewals,
  } = useQuery<RenewalItem[]>({
    queryKey: ['renewals_needed'],
    queryFn: async () => {
      // 1. Fetch all enrollments
      const { data: enrollments, error: enrollError } = await supabaseClient
        .from('student_classes')
        .select('student_id, student:users!student_classes_student_id_fkey(id, full_name, phone), class_id, class:classes(id, name, price_per_8_sessions, subject:subjects(name))');

      if (enrollError) throw enrollError;

      // 2. Fetch all active subscriptions
      const { data: activeSubs, error: subsError } = await supabaseClient
        .from('student_subscriptions')
        .select('student_id, class_id')
        .eq('status', 'active');

      if (subsError) throw subsError;

      const activeSubKeys = new Set(
        (activeSubs || []).map((sub) => `${sub.student_id}_${sub.class_id}`)
      );

      // 3. Filter enrollments that lack an active subscription
      const filtered = (enrollments || [])
        .filter((enroll) => !activeSubKeys.has(`${enroll.student_id}_${enroll.class_id}`))
        .map((enroll: any) => ({
          student_id: enroll.student_id,
          student: enroll.student,
          class_id: enroll.class_id,
          class: enroll.class,
        }));

      return filtered as RenewalItem[];
    },
  });

  useFocusEffect(
    React.useCallback(() => {
      refetchRooms();
      refetchSlots();
      refetchRenewals();
    }, [refetchRooms, refetchSlots, refetchRenewals])
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([
      refetchRooms(),
      refetchSlots(),
      refetchRenewals(),
    ]);
    setIsRefreshing(false);
  };

  const segments = useSegments();
  const isAdmin = segments[0] === '(superadmin)';

  const handleRouteToPayment = (studentId: string, classId: string) => {
    // Set auto-select params in the module-level store before navigating
    const { pendingAutoSelect } = require('./payments');
    pendingAutoSelect.studentId = studentId;
    pendingAutoSelect.classId = classId;
    // Route to payments screen
    router.push(isAdmin ? '/(superadmin)/payments' : '/(secretary)/payments');
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return '';
    // Format "14:00:00" to "14:00"
    return timeStr.substring(0, 5);
  };

  const renderRoomItem = ({ item }: { item: RoomItem }) => {
    const roomSlots = todaySlots.filter((slot) => slot.room_id === item.id);

    return (
      <GlassCard intensity="medium" className="border border-slate-800/85 p-5 mb-5 rounded-2xl">
        <View className="flex-row items-center justify-between border-b border-slate-850 pb-3 mb-3">
          <View className="flex-row items-center gap-1.5 bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
            <Users size={12} color="#64748b" />
            <Text className="text-slate-400 font-cairo text-xs">{item.capacity} مقعد</Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Text className="text-white font-cairoBold text-base">{item.name}</Text>
            <View className="w-8 h-8 bg-emerald-950/80 rounded-lg items-center justify-center border border-emerald-900/60">
              <DoorOpen size={16} color="#10b981" />
            </View>
          </View>
        </View>

        {roomSlots.length === 0 ? (
          <View className="py-2 items-end">
            <Text className="text-slate-500 font-cairo text-xs">الحجرة شاغرة اليوم ({arabicDayNames[todayDayOfWeek]})</Text>
          </View>
        ) : (
          <View className="gap-3">
            {roomSlots.map((slot) => {
              const subjectName = slot.class?.subject?.name || '';
              const className = slot.class?.name || '';
              const teacherName = slot.class?.teacher?.full_name || '';
              const classColor = slot.class?.color || '#334155'; // Default border color

              return (
                <View
                  key={slot.id}
                  className="bg-slate-900/50 border border-slate-850 p-3.5 rounded-xl flex-row-reverse items-center justify-between gap-3"
                >
                  {/* Right: Color strip & Info */}
                  <View className="flex-row-reverse items-center gap-3 flex-1">
                    {/* Color indicator strip */}
                    <View 
                      style={{ 
                        width: 4.5, 
                        height: 32, 
                        backgroundColor: classColor, 
                        borderRadius: 2 
                      }} 
                    />
                    
                    {/* Text Info */}
                    <View className="items-end flex-1 pl-2">
                      <Text 
                        className="text-white font-cairoBold text-sm text-right leading-5"
                        numberOfLines={1}
                      >
                        {subjectName} ({className})
                      </Text>
                      
                      <View className="flex-row-reverse items-center gap-1.5 mt-1">
                        <User size={11} color="#64748b" />
                        <Text 
                          className="text-slate-400 font-cairo text-[11px] text-right"
                          numberOfLines={1}
                        >
                          {teacherName}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Left: Time Badge */}
                  <View className="flex-row items-center gap-1 bg-slate-950/60 px-2.5 py-1 rounded-lg border border-slate-850 flex-none">
                    <Clock size={11} color="#64748b" />
                    <Text className="text-slate-400 font-cairo text-xs">
                      {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </GlassCard>
    );
  };

  const renderRenewalRow = ({ item }: { item: RenewalItem }) => {
    return (
      <GlassCard intensity="medium" className="border border-slate-800/80 p-4 mb-4">
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => handleRouteToPayment(item.student.id, item.class.id)}
            className="flex-row items-center bg-emerald-600 active:bg-emerald-700 px-3.5 py-2 rounded-xl gap-1.5 shadow-md shadow-emerald-950"
          >
            <ChevronLeft size={14} color="#ffffff" />
            <Text className="text-white font-cairoBold text-xs">تجديد وقبض</Text>
          </Pressable>

          <View className="items-end flex-1 mr-4">
            <Text className="text-white font-cairoBold text-base text-right">
              {item.student.full_name}
            </Text>
            <Text className="text-slate-400 font-cairo text-xs mt-1 text-right">
              {item.class.subject?.name} — {item.class.name}
            </Text>
            <View className="flex-row items-center justify-end mt-1.5 gap-1">
              <Text className="text-slate-500 font-cairo text-xs">{item.student.phone}</Text>
            </View>
          </View>

          <View className="w-10 h-10 bg-amber-950/40 border border-amber-900/60 rounded-full items-center justify-center">
            <AlertTriangle size={18} color="#f59e0b" />
          </View>
        </View>
      </GlassCard>
    );
  };

  return (
    <View className="flex-1 bg-slate-950 px-4 pt-4">
      {/* Arabic Title & Date Banner */}
      <View className="items-end mb-4">
        <Text className="text-white font-cairoBold text-xl">المراقبة والجدول</Text>
        <Text className="text-slate-400 font-cairo text-xs mt-1">
          {arabicDayNames[todayDayOfWeek]}، {safeFormatDate(new Date())}
        </Text>
      </View>

      {/* Tabs Selector */}
      <View className="flex-row bg-slate-900 border border-slate-850 p-1 rounded-xl mb-5">
        <Pressable
          onPress={() => setActiveTab('renewals')}
          className={`flex-1 py-2.5 rounded-lg items-center justify-center flex-row gap-2 ${
            activeTab === 'renewals' ? 'bg-slate-800 border border-slate-700/60' : ''
          }`}
        >
          {renewals.length > 0 && (
            <View className="bg-amber-600 px-1.5 py-0.5 rounded-full min-w-[18px] items-center justify-center">
              <Text className="text-white font-cairoBold text-[9px]">{renewals.length}</Text>
            </View>
          )}
          <Text
            className={`font-cairoBold text-xs ${
              activeTab === 'renewals' ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            بحاجة لتجديد
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('timetable')}
          className={`flex-1 py-2.5 rounded-lg items-center justify-center flex-row gap-2 ${
            activeTab === 'timetable' ? 'bg-slate-800 border border-slate-700/60' : ''
          }`}
        >
          <Text
            className={`font-cairoBold text-xs ${
              activeTab === 'timetable' ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            حالة الحجرات اليوم
          </Text>
        </Pressable>
      </View>

      {/* Tab Contents */}
      {activeTab === 'timetable' ? (
        <>
          {(errorRooms || errorSlots) && <ErrorBanner message="تعذر تحميل الجدول الدراسي وحالة الحجرات." />}

          {isLoadingRooms || isLoadingSlots ? (
            <View className="gap-3">
              {[1, 2, 3].map((n) => (
                <LoadingSkeleton key={n} height={120} />
              ))}
            </View>
          ) : rooms.length === 0 ? (
            <EmptyState
              title="لا توجد حجرات"
              description="لم يتم تهيئة أي حجرات دراسية بعد في لوحة التحكم."
              icon={DoorOpen}
            />
          ) : (
            <FlatList
              data={rooms}
              renderItem={renderRoomItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 80 }}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  tintColor="#10b981"
                />
              }
            />
          )}
        </>
      ) : (
        <>
          {errorRenewals && <ErrorBanner message="تعذر تحميل قائمة تجديد الاشتراكات." />}

          {isLoadingRenewals ? (
            <View className="gap-3">
              {[1, 2, 3].map((n) => (
                <LoadingSkeleton key={n} height={90} />
              ))}
            </View>
          ) : renewals.length === 0 ? (
            <EmptyState
              title="الاشتراكات ممتازة!"
              description="جميع الطلاب المسجلين لديهم اشتراكات وحصص دفع نشطة."
              icon={CreditCard}
            />
          ) : (
            <FlatList
              data={renewals}
              renderItem={renderRenewalRow}
              keyExtractor={(item) => `${item.student_id}_${item.class_id}`}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 80 }}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  tintColor="#10b981"
                />
              }
            />
          )}
        </>
      )}
    </View>
  );
}
