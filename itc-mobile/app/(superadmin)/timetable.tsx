import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  FlatList,
  Alert,
  ActivityIndicator,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { GlassCard } from '../../src/components/GlassCard';
import { StatusBadge } from '../../src/components/StatusBadge';
import { BottomSheet } from '../../src/components/BottomSheet';
import { EmptyState } from '../../src/components/EmptyState';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import { Calendar, Plus, Trash2, Home, Clock, AlertTriangle, User, BookOpen } from 'lucide-react-native';

interface Room {
  id: string;
  name: string;
  capacity: number;
}

interface ClassItem {
  id: string;
  name: string;
  teacher_id: string | null;
  subject_id: string | null;
  teacher?: { full_name: string } | null;
}

interface TimetableSlot {
  id: string;
  class_id: string;
  room_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  class?: {
    id: string;
    name: string;
    teacher_id: string | null;
    teacher?: { id: string; full_name: string } | null;
    subject?: { name: string } | null;
  } | null;
  room?: Room | null;
}

const DAYS = [
  { id: 0, name: 'السبت' },
  { id: 1, name: 'الأحد' },
  { id: 2, name: 'الإثنين' },
  { id: 3, name: 'الثلاثاء' },
  { id: 4, name: 'الأربعاء' },
  { id: 5, name: 'الخميس' },
];

const TIME_SLOTS = [
  { start: '08:00:00', end: '09:30:00', label: '08:00 - 09:30' },
  { start: '09:30:00', end: '11:00:00', label: '09:30 - 11:00' },
  { start: '11:00:00', end: '12:30:00', label: '11:00 - 12:30' },
  { start: '12:30:00', end: '14:00:00', label: '12:30 - 14:00' },
  { start: '14:00:00', end: '15:30:00', label: '14:00 - 15:30' },
  { start: '15:30:00', end: '17:00:00', label: '15:30 - 17:00' },
  { start: '17:00:00', end: '18:30:00', label: '17:00 - 18:30' },
  { start: '18:30:00', end: '20:00:00', label: '18:30 - 20:00' },
];

export default function TimetableScreen() {
  const queryClient = useQueryClient();

  // Navigation & View settings
  const [selectedDay, setSelectedDay] = useState<number>(0); // Default: Saturday (0)
  const [viewMode, setViewMode] = useState<'timeline' | 'grid'>('timeline');

  // Booking form modal state
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [targetRoom, setTargetRoom] = useState<Room | null>(null);
  const [targetTimeSlot, setTargetTimeSlot] = useState<{ start: string; end: string; label: string } | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Queries
  const { data: rooms = [], isLoading: isLoadingRooms, error: errorRooms } = useQuery<Room[]>({
    queryKey: ['rooms'],
    queryFn: async () => {
      const { data, error } = await supabaseClient.from('rooms').select('*').order('name', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: activeClasses = [] } = useQuery<ClassItem[]>({
    queryKey: ['activeClasses'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('classes')
        .select('*, teacher:users!classes_teacher_id_fkey(full_name)')
        .eq('is_active', true)
        .order('name', { ascending: true });
      if (error) throw error;
      return data as ClassItem[];
    },
  });

  const { data: slots = [], isLoading: isLoadingSlots, error: errorSlots, refetch: refetchSlots } = useQuery<TimetableSlot[]>({
    queryKey: ['timetable_slots', selectedDay],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('timetable_slots')
        .select('*, class:classes(*, teacher:users!classes_teacher_id_fkey(id, full_name), subject:subjects(name)), room:rooms(*)')
        .eq('day_of_week', selectedDay);
      if (error) throw error;
      return data as TimetableSlot[];
    },
  });

  // Mutations
  const addSlotMutation = useMutation({
    mutationFn: async (newSlot: { class_id: string; room_id: string; day_of_week: number; start_time: string; end_time: string }) => {
      const { error } = await supabaseClient.from('timetable_slots').insert(newSlot);
      if (error) throw error;
    },
    onSuccess: () => {
      setIsBookingOpen(false);
      queryClient.invalidateQueries({ queryKey: ['timetable_slots', selectedDay] });
    },
    onError: (err: any) => {
      if (err.code === '23505' || err.message?.includes('overlap') || err.message?.includes('unique')) {
        setBookingError('عذراً، هذه القاعة محجوزة بالفعل في هذا الوقت.');
      } else {
        setBookingError(err.message || 'فشل في حفظ الحصة الدراسية.');
      }
    },
  });

  const deleteSlotMutation = useMutation({
    mutationFn: async (slotId: string) => {
      const { error } = await supabaseClient.from('timetable_slots').delete().eq('id', slotId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetable_slots', selectedDay] });
    },
    onError: (err: any) => {
      Alert.alert('خطأ', err.message || 'فشل في إلغاء الحجز.');
    },
  });

  // Check for teacher collision
  const getTeacherConflictWarning = () => {
    if (!selectedClassId || !targetTimeSlot) return null;
    const chosenClass = activeClasses.find((c) => c.id === selectedClassId);
    if (!chosenClass || !chosenClass.teacher_id) return null;

    // Check if teacher is scheduled in any other slot at the same day & time
    const conflictExists = slots.some(
      (s) =>
        s.start_time === targetTimeSlot.start &&
        s.class?.teacher_id === chosenClass.teacher_id
    );

    if (conflictExists) {
      return `تنبيه: الأستاذ (${chosenClass.teacher?.full_name || 'المحدد'}) لديه حصة أخرى في هذا الوقت!`;
    }
    return null;
  };

  const handleOpenBooking = (room: Room, timeSlot: typeof TIME_SLOTS[0]) => {
    setTargetRoom(room);
    setTargetTimeSlot(timeSlot);
    setSelectedClassId(activeClasses.length > 0 ? activeClasses[0].id : null);
    setBookingError(null);
    setShowClassPicker(false);
    setIsBookingOpen(true);
  };

  const handleConfirmBooking = () => {
    if (!selectedClassId || !targetRoom || !targetTimeSlot) return;

    setSubmitting(true);
    addSlotMutation.mutate(
      {
        class_id: selectedClassId,
        room_id: targetRoom.id,
        day_of_week: selectedDay,
        start_time: targetTimeSlot.start,
        end_time: targetTimeSlot.end,
      },
      {
        onSettled: () => setSubmitting(false),
      }
    );
  };

  const handleDeleteBooking = (slot: TimetableSlot) => {
    Alert.alert(
      'إلغاء الحصة الدراسية',
      `هل أنت متأكد من رغبتك في إلغاء حصة "${slot.class?.name}" في قاعة "${slot.room?.name}"؟`,
      [
        { text: 'تراجع', style: 'cancel' },
        { text: 'إلغاء الحجز', style: 'destructive', onPress: () => deleteSlotMutation.mutate(slot.id) },
      ]
    );
  };

  const teacherConflictWarning = getTeacherConflictWarning();

  // Helper to find slot
  const findSlot = (roomId: string, start_time: string) => {
    return slots.find((s) => s.room_id === roomId && s.start_time === start_time);
  };

  // Rendering Components
  return (
    <View className="flex-1 bg-slate-950 px-6 pt-6">
      {/* Day Selector Header */}
      <View className="mb-4">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {DAYS.map((d) => (
            <Pressable
              key={d.id}
              onPress={() => setSelectedDay(d.id)}
              className={`px-5 py-2.5 rounded-full border ${
                selectedDay === d.id
                  ? 'bg-blue-600 border-blue-500'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              <Text className={`font-cairoBold text-xs ${selectedDay === d.id ? 'text-white' : 'text-slate-400'}`}>
                {d.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* View Toggle */}
      <View className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-1.5 mb-6">
        <Pressable
          onPress={() => setViewMode('grid')}
          className={`flex-1 py-2 rounded-lg justify-center items-center ${
            viewMode === 'grid' ? 'bg-blue-600' : 'bg-transparent'
          }`}
        >
          <Text className={`font-cairoBold text-xs ${viewMode === 'grid' ? 'text-white' : 'text-slate-400'}`}>
            الجدول العام (Grid)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setViewMode('timeline')}
          className={`flex-1 py-2 rounded-lg justify-center items-center ${
            viewMode === 'timeline' ? 'bg-blue-600' : 'bg-transparent'
          }`}
        >
          <Text className={`font-cairoBold text-xs ${viewMode === 'timeline' ? 'text-white' : 'text-slate-400'}`}>
            المخطط الزمني (Timeline)
          </Text>
        </Pressable>
      </View>

      {/* Main Content Area */}
      {isLoadingRooms || isLoadingSlots ? (
        <View className="flex-1 gap-4">
          <LoadingSkeleton variant="text" width="100%" height={100} />
          <LoadingSkeleton variant="text" width="100%" height={100} />
          <LoadingSkeleton variant="text" width="100%" height={100} />
        </View>
      ) : errorRooms || errorSlots ? (
        <ErrorBanner message="فشل تحميل بيانات الجدول." onRetry={refetchSlots} className="my-auto" />
      ) : rooms.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="لا توجد قاعات"
          description="يرجى إضافة قاعات دراسية أولاً في شاشة الصفوف لتتمكن من جدولة الحصص."
          actionLabel="الذهاب لإدارة القاعات"
          onAction={() => {}} // Could link or instruct
        />
      ) : (
        viewMode === 'timeline' ? (
          /* Timeline view: Standard vertical time slots, rooms nested horizontally */
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
            {TIME_SLOTS.map((ts, index) => (
              <View key={index} className="mb-6 border-b border-slate-900 pb-4">
                {/* Time Slot Heading */}
                <View className="flex-row items-center gap-2 mb-3 justify-end">
                  <Text className="text-blue-400 font-inter text-sm font-semibold">{ts.label}</Text>
                  <Clock size={14} color="#60a5fa" />
                </View>

                {/* Rooms scrollbar */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                  {rooms.map((room) => {
                    const booked = findSlot(room.id, ts.start);
                    return booked ? (
                      <Pressable
                        key={room.id}
                        onPress={() => handleDeleteBooking(booked)}
                        style={{ width: 190 }}
                      >
                        <GlassCard intensity="high" className="border border-blue-900 bg-blue-950/60 p-3 h-28 justify-between">
                          <View className="items-end">
                            <Text className="text-white font-cairoBold text-xs text-right leading-5" numberOfLines={1}>
                              {booked.class?.name}
                            </Text>
                            <Text className="text-blue-300 font-cairo text-[10px] text-right mt-0.5">
                              {booked.class?.subject?.name}
                            </Text>
                          </View>
                          <View className="flex-row items-center justify-between border-t border-blue-900/50 pt-1.5 mt-2">
                            <Trash2 size={12} color="#ef4444" />
                            <View className="flex-row items-center gap-1">
                              <Text className="text-slate-300 font-cairo text-[10px]">{booked.class?.teacher?.full_name}</Text>
                              <User size={10} color="#cbd5e1" />
                            </View>
                          </View>
                        </GlassCard>
                      </Pressable>
                    ) : (
                      <Pressable
                        key={room.id}
                        onPress={() => handleOpenBooking(room, ts)}
                        style={{ width: 190 }}
                        className="border border-dashed border-slate-800 bg-slate-900/20 rounded-xl p-3 h-28 justify-between items-center"
                      >
                        <View className="items-end w-full">
                          <Text className="text-slate-400 font-cairoBold text-xs text-right">{room.name}</Text>
                          <Text className="text-slate-500 font-cairo text-[10px] text-right mt-0.5">السعة: {room.capacity} طالباً</Text>
                        </View>
                        <View className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 justify-center items-center">
                          <Plus size={14} color="#94a3b8" />
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ))}
          </ScrollView>
        ) : (
          /* Grid View: Left-hand Room headers, Horizontal time slots */
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-col">
                {/* Header Row */}
                <View className="flex-row border-b border-slate-800 pb-2">
                  <View style={{ width: 120 }} className="justify-center items-end pr-3">
                    <Text className="text-slate-400 font-cairo text-xs">القاعة / الوقت</Text>
                  </View>
                  {TIME_SLOTS.map((ts, idx) => (
                    <View key={idx} style={{ width: 140 }} className="justify-center items-center border-l border-slate-900">
                      <Text className="text-slate-400 font-inter text-[11px] font-medium">{ts.label}</Text>
                    </View>
                  ))}
                </View>

                {/* Grid Rows (Rooms) */}
                {rooms.map((room) => (
                  <View key={room.id} className="flex-row border-b border-slate-900/60 py-3 items-center">
                    {/* Room Name Column */}
                    <View style={{ width: 120 }} className="justify-center items-end pr-3">
                      <Text className="text-white font-cairoBold text-xs text-right" numberOfLines={1}>{room.name}</Text>
                      <Text className="text-slate-500 font-cairo text-[9px] text-right mt-0.5">سعة {room.capacity}</Text>
                    </View>

                    {/* Time Slot cells */}
                    {TIME_SLOTS.map((ts, idx) => {
                      const booked = findSlot(room.id, ts.start);
                      return (
                        <View key={idx} style={{ width: 140 }} className="px-2 border-l border-slate-900/60">
                          {booked ? (
                            <Pressable
                              onPress={() => handleDeleteBooking(booked)}
                              className="bg-blue-950/80 border border-blue-900 rounded-lg p-2 h-14 justify-between"
                            >
                              <Text className="text-white font-cairoBold text-[10px] text-right leading-3" numberOfLines={1}>
                                {booked.class?.name}
                              </Text>
                              <Text className="text-slate-400 font-cairo text-[9px] text-right" numberOfLines={1}>
                                {booked.class?.teacher?.full_name}
                              </Text>
                            </Pressable>
                          ) : (
                            <Pressable
                              onPress={() => handleOpenBooking(room, ts)}
                              className="border border-dashed border-slate-800 rounded-lg p-2 h-14 justify-center items-center bg-slate-950 active:bg-slate-900"
                            >
                              <Plus size={10} color="#475569" />
                            </Pressable>
                          )}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </ScrollView>
          </ScrollView>
        )
      )}

      {/* Booking Drawer BottomSheet */}
      <BottomSheet
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        title="جدولة حصة دراسية جديدة"
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View className="py-4">
            {bookingError && (
              <View className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-5">
                <Text className="text-red-400 font-cairo text-sm text-right leading-5">{bookingError}</Text>
              </View>
            )}

            {/* Target Preset Cards */}
            <View className="flex-row gap-3 mb-5 justify-end">
              <View className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-3 items-end">
                <Text className="text-slate-400 font-cairo text-[10px] mb-1">الوقت</Text>
                <View className="flex-row items-center gap-1">
                  <Text className="text-white font-inter text-xs font-semibold">{targetTimeSlot?.label}</Text>
                  <Clock size={12} color="#60a5fa" />
                </View>
              </View>
              <View className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-3 items-end">
                <Text className="text-slate-400 font-cairo text-[10px] mb-1">القاعة الدراسية</Text>
                <View className="flex-row items-center gap-1.5">
                  <Text className="text-white font-cairoBold text-xs">{targetRoom?.name}</Text>
                  <Home size={12} color="#3b82f6" />
                </View>
              </View>
            </View>

            {/* Class Dropdown Selection (Inline Expand list inside Sheet) */}
            <View className="mb-6">
              <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">الصف الدراسي</Text>
              {activeClasses.length === 0 ? (
                <View className="w-full border border-slate-800 rounded-xl bg-slate-900/50 p-4 items-center">
                  <Text className="text-slate-400 font-cairo text-xs">لا يوجد صفوف نشطة متوفرة. يرجى تفعيل أو إنشاء صف أولاً.</Text>
                </View>
              ) : (
                <>
                  <Pressable
                    onPress={() => setShowClassPicker(!showClassPicker)}
                    className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 flex-row justify-between items-center"
                  >
                    <Text className="text-slate-500 font-cairo text-sm">▼</Text>
                    <Text className="text-white font-cairo text-sm">
                      {activeClasses.find((c) => c.id === selectedClassId)?.name || 'اختر صفاً دراسياً...'}
                    </Text>
                  </Pressable>

                  {showClassPicker && (
                    <View className="bg-slate-900 border border-slate-800 rounded-xl mt-2 max-h-48 overflow-hidden">
                      <ScrollView nestedScrollEnabled>
                        {activeClasses.map((item) => (
                          <Pressable
                            key={item.id}
                            onPress={() => {
                              setSelectedClassId(item.id);
                              setShowClassPicker(false);
                              setBookingError(null);
                            }}
                            className={`p-3 border-b border-slate-800/60 items-end ${
                              selectedClassId === item.id ? 'bg-blue-600/10' : 'bg-transparent'
                            }`}
                          >
                            <Text className={`font-cairoBold text-xs ${selectedClassId === item.id ? 'text-blue-400' : 'text-slate-200'}`}>
                              {item.name}
                            </Text>
                            <Text className="text-slate-400 font-cairo text-[10px] mt-0.5">الأستاذ: {item.teacher?.full_name || 'غير محدد'}</Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    </View>
                  )}
                </>
              )}
            </View>

            {/* Teacher Collision Warnings */}
            {teacherConflictWarning && (
              <View className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-6 flex-row items-center gap-2 justify-end">
                <Text className="text-amber-400 font-cairo text-xs text-right leading-5 flex-1">{teacherConflictWarning}</Text>
                <AlertTriangle size={14} color="#f59e0b" />
              </View>
            )}

            {/* Actions */}
            <View className="flex-row gap-3 w-full">
              <Pressable
                onPress={() => setIsBookingOpen(false)}
                disabled={submitting}
                className="flex-1 py-3.5 rounded-xl bg-slate-900 border border-slate-800 justify-center items-center"
              >
                <Text className="text-slate-300 font-cairoBold text-sm">إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmBooking}
                disabled={submitting || !selectedClassId}
                className="flex-1 py-3.5 rounded-xl bg-blue-600 justify-center items-center flex-row gap-2"
              >
                {submitting && <ActivityIndicator size="small" color="white" />}
                <Text className="text-white font-cairoBold text-sm">تأكيد الجدولة</Text>
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </BottomSheet>
    </View>
  );
}
