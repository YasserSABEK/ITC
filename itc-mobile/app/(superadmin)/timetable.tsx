import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { GlassCard } from '../../src/components/GlassCard';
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
  color: string | null;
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
    color: string | null;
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
  { id: 6, name: 'الجمعة' },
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

  // Navigation
  const [selectedDay, setSelectedDay] = useState<number>(0); // Default: Saturday (0)

  // Booking form modal state
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [targetTimeSlot, setTargetTimeSlot] = useState<{ start: string; end: string; label: string } | null>(null);
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [showRoomPicker, setShowRoomPicker] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Filters state
  const [filterTeacherId, setFilterTeacherId] = useState<string | null>(null);
  const [filterClassId, setFilterClassId] = useState<string | null>(null);
  const [showTeacherFilterPicker, setShowTeacherFilterPicker] = useState(false);
  const [showClassFilterPicker, setShowClassFilterPicker] = useState(false);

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

  const activeTeachers = useMemo(() => {
    return activeClasses.reduce((acc, c) => {
      if (c.teacher_id && c.teacher?.full_name) {
        if (!acc.some((t) => t.id === c.teacher_id)) {
          acc.push({ id: c.teacher_id, name: c.teacher.full_name });
        }
      }
      return acc;
    }, [] as { id: string; name: string }[]);
  }, [activeClasses]);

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
      queryClient.invalidateQueries({ queryKey: ['timetable_slots'] });
      queryClient.invalidateQueries({ queryKey: ['today_timetable_slots'] });
      queryClient.invalidateQueries({ queryKey: ['student_timetable'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_timetable'] });
      refetchSlots();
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
      queryClient.invalidateQueries({ queryKey: ['timetable_slots'] });
      queryClient.invalidateQueries({ queryKey: ['today_timetable_slots'] });
      queryClient.invalidateQueries({ queryKey: ['student_timetable'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_timetable'] });
      refetchSlots();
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

  // Open booking: pre-fill room + time from the cell tapped, but allow changing them
  const handleOpenBooking = (room: Room, timeSlot: typeof TIME_SLOTS[0]) => {
    setSelectedRoomId(room.id);
    setTargetTimeSlot(timeSlot);
    setSelectedClassId(activeClasses.length > 0 ? activeClasses[0].id : null);
    setBookingError(null);
    setShowClassPicker(false);
    setShowRoomPicker(false);
    setIsBookingOpen(true);
  };

  // Open booking with just the time slot (from the floating button)
  const handleOpenBookingGeneric = () => {
    setSelectedRoomId(rooms.length > 0 ? rooms[0].id : null);
    setTargetTimeSlot(TIME_SLOTS[0]);
    setSelectedClassId(activeClasses.length > 0 ? activeClasses[0].id : null);
    setBookingError(null);
    setShowClassPicker(false);
    setShowRoomPicker(false);
    setIsBookingOpen(true);
  };

  const handleConfirmBooking = () => {
    if (!selectedClassId || !selectedRoomId || !targetTimeSlot) return;

    setSubmitting(true);
    addSlotMutation.mutate(
      {
        class_id: selectedClassId,
        room_id: selectedRoomId,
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

  // Rendering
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

      {/* Filters Bar */}
      <View style={{ zIndex: 100 }} className="mb-4 flex-row gap-3 justify-end">
        {/* Class Filter */}
        <View className="flex-1 relative">
          <Pressable
            onPress={() => {
              setShowClassFilterPicker(!showClassFilterPicker);
              setShowTeacherFilterPicker(false);
            }}
            className="flex-row items-center justify-between bg-slate-900 border border-slate-800/80 rounded-xl px-3 py-2"
          >
            <Text className="text-slate-500 font-cairo text-xs">▼</Text>
            <View className="flex-row items-center gap-1.5">
              <Text className="text-white font-cairo text-xs" numberOfLines={1}>
                {filterClassId ? activeClasses.find(c => c.id === filterClassId)?.name : 'الكل (الصف)'}
              </Text>
              {filterClassId && activeClasses.find(c => c.id === filterClassId)?.color && (
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: activeClasses.find(c => c.id === filterClassId)?.color || '#3b82f6' }} />
              )}
              <BookOpen size={11} color="#3b82f6" />
            </View>
          </Pressable>
          
          {showClassFilterPicker && (
            <View style={{ zIndex: 200 }} className="absolute top-10 right-0 left-0 bg-slate-900 border border-slate-800 rounded-xl max-h-48 overflow-hidden shadow-2xl">
              <ScrollView nestedScrollEnabled>
                <Pressable
                  onPress={() => {
                    setFilterClassId(null);
                    setShowClassFilterPicker(false);
                  }}
                  className={`p-2.5 border-b border-slate-800/60 items-end ${!filterClassId ? 'bg-blue-600/10' : ''}`}
                >
                  <Text className="text-slate-200 font-cairo text-xs">الكل (الصف)</Text>
                </Pressable>
                {activeClasses
                  .filter((cls) => !filterTeacherId || cls.teacher_id === filterTeacherId)
                  .map((cls) => (
                    <Pressable
                      key={cls.id}
                      onPress={() => {
                        setFilterClassId(cls.id);
                        setShowClassFilterPicker(false);
                      }}
                      className={`p-2.5 border-b border-slate-800/60 items-end ${filterClassId === cls.id ? 'bg-blue-600/10' : ''}`}
                    >
                      <View className="flex-row items-center gap-1.5">
                        <Text className="text-slate-200 font-cairo text-xs">{cls.name}</Text>
                        {cls.color && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: cls.color }} />}
                      </View>
                    </Pressable>
                  ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Teacher Filter */}
        <View className="flex-1 relative">
          <Pressable
            onPress={() => {
              setShowTeacherFilterPicker(!showTeacherFilterPicker);
              setShowClassFilterPicker(false);
            }}
            className="flex-row items-center justify-between bg-slate-900 border border-slate-800/80 rounded-xl px-3 py-2"
          >
            <Text className="text-slate-500 font-cairo text-xs">▼</Text>
            <View className="flex-row items-center gap-1.5">
              <Text className="text-white font-cairo text-xs" numberOfLines={1}>
                {filterTeacherId ? activeTeachers.find(t => t.id === filterTeacherId)?.name : 'الكل (الأستاذ)'}
              </Text>
              <User size={11} color="#3b82f6" />
            </View>
          </Pressable>
          
          {showTeacherFilterPicker && (
            <View style={{ zIndex: 200 }} className="absolute top-10 right-0 left-0 bg-slate-900 border border-slate-800 rounded-xl max-h-48 overflow-hidden shadow-2xl">
              <ScrollView nestedScrollEnabled>
                <Pressable
                  onPress={() => {
                    setFilterTeacherId(null);
                    setShowTeacherFilterPicker(false);
                  }}
                  className={`p-2.5 border-b border-slate-800/60 items-end ${!filterTeacherId ? 'bg-blue-600/10' : ''}`}
                >
                  <Text className="text-slate-200 font-cairo text-xs">الكل (الأستاذ)</Text>
                </Pressable>
                {activeTeachers.map((t) => (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      setFilterTeacherId(t.id);
                      setShowTeacherFilterPicker(false);
                      
                      // Auto-reset class filter if currently selected class doesn't belong to this teacher
                      if (filterClassId) {
                        const currentClass = activeClasses.find(c => c.id === filterClassId);
                        if (currentClass && currentClass.teacher_id !== t.id) {
                          setFilterClassId(null);
                        }
                      }
                    }}
                    className={`p-2.5 border-b border-slate-800/60 items-end ${filterTeacherId === t.id ? 'bg-blue-600/10' : ''}`}
                  >
                    <Text className="text-slate-200 font-cairo text-xs">{t.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </View>

      {/* Main Content Area — Grid View Only */}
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
          onAction={() => {}}
        />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-col">
              {/* Header Row */}
              <View className="flex-row border-b border-slate-800 pb-2">
                <View style={{ width: 120 }} className="justify-center items-end pr-3">
                  <Text className="text-slate-400 font-cairo text-xs">القاعة / الوقت</Text>
                </View>
                {TIME_SLOTS.map((ts, idx) => (
                  <View key={idx} style={{ width: 180 }} className="justify-center items-center border-l border-slate-900">
                    <Text className="text-slate-300 font-cairoBold text-xs">{ts.label}</Text>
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
                    
                    // Filter match detection
                    const matchesTeacher = !filterTeacherId || (booked && booked.class?.teacher_id === filterTeacherId);
                    const matchesClass = !filterClassId || (booked && booked.class_id === filterClassId);
                    const isFaded = booked && (!matchesTeacher || !matchesClass);

                    return (
                      <View key={idx} style={{ width: 180 }} className="px-2 border-l border-slate-900/60">
                        {booked ? (
                          <Pressable
                            onPress={() => {
                              if (!isFaded) handleDeleteBooking(booked);
                            }}
                            disabled={isFaded}
                            style={{ 
                              backgroundColor: (booked.class?.color || '#3b82f6') + '20', 
                              borderColor: (booked.class?.color || '#3b82f6') + '80',
                              opacity: isFaded ? 0.15 : 1
                            }}
                            className="border rounded-xl p-2.5 h-[72px] justify-between"
                          >
                            <Text className="text-white font-cairoBold text-[11px] text-right leading-4" numberOfLines={1}>
                              {booked.class?.name}
                            </Text>
                            <View className="flex-row items-center justify-between">
                              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: booked.class?.color || '#3b82f6' }} />
                              <Text className="text-slate-400 font-cairo text-[10px] text-right" numberOfLines={1}>
                                {booked.class?.teacher?.full_name}
                              </Text>
                            </View>
                          </Pressable>
                        ) : (
                          <Pressable
                            onPress={() => handleOpenBooking(room, ts)}
                            className="border border-dashed border-slate-800 rounded-xl p-2 h-[72px] justify-center items-center bg-slate-950 active:bg-slate-900"
                          >
                            <Plus size={12} color="#475569" />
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
      )}

      {/* Floating Add Button */}
      <View className="absolute bottom-6 left-6 right-6">
        <Pressable
          onPress={handleOpenBookingGeneric}
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          className="w-full py-4 rounded-xl bg-blue-600 justify-center items-center flex-row gap-2 shadow-lg shadow-blue-500/20"
        >
          <Plus size={18} color="white" />
          <Text className="text-white font-cairoBold text-base">إضافة حصة جديدة</Text>
        </Pressable>
      </View>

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

            {/* Time Slot info card */}
            <View className="bg-slate-900 border border-slate-800 rounded-xl p-3 items-end mb-5">
              <Text className="text-slate-400 font-cairo text-[10px] mb-1">الوقت</Text>
              <View className="flex-row items-center gap-1">
                <Text className="text-white font-inter text-xs font-semibold">{targetTimeSlot?.label}</Text>
                <Clock size={12} color="#60a5fa" />
              </View>
            </View>

            {/* Class Dropdown */}
            <View className="mb-5">
              <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">الصف الدراسي</Text>
              {activeClasses.length === 0 ? (
                <View className="w-full border border-slate-800 rounded-xl bg-slate-900/50 p-4 items-center">
                  <Text className="text-slate-400 font-cairo text-xs">لا يوجد صفوف نشطة متوفرة. يرجى تفعيل أو إنشاء صف أولاً.</Text>
                </View>
              ) : (
                <>
                  <Pressable
                    onPress={() => { setShowClassPicker(!showClassPicker); setShowRoomPicker(false); }}
                    className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 flex-row justify-between items-center"
                  >
                    <Text className="text-slate-500 font-cairo text-sm">▼</Text>
                    <View className="flex-row items-center gap-2">
                      <Text className="text-white font-cairo text-sm">
                        {activeClasses.find((c) => c.id === selectedClassId)?.name || 'اختر صفاً دراسياً...'}
                      </Text>
                      {activeClasses.find((c) => c.id === selectedClassId)?.color && (
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: activeClasses.find((c) => c.id === selectedClassId)?.color || '#3b82f6' }} />
                      )}
                      <BookOpen size={14} color="#3b82f6" />
                    </View>
                  </Pressable>

                  {showClassPicker && (
                    <View className="bg-slate-900 border border-slate-800 rounded-xl mt-2 max-h-48 overflow-hidden">
                      <ScrollView nestedScrollEnabled>
                        {activeClasses
                          .filter((item) => !filterTeacherId || item.teacher_id === filterTeacherId)
                          .map((item) => (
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
                              <View className="flex-row items-center gap-2">
                                <Text className={`font-cairoBold text-xs ${selectedClassId === item.id ? 'text-blue-400' : 'text-slate-200'}`}>
                                  {item.name}
                                </Text>
                                {item.color && (
                                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.color }} />
                                )}
                              </View>
                              <Text className="text-slate-400 font-cairo text-[10px] mt-0.5">الأستاذ: {item.teacher?.full_name || 'غير محدد'}</Text>
                            </Pressable>
                          ))}
                      </ScrollView>
                    </View>
                  )}
                </>
              )}
            </View>

            {/* Room Dropdown */}
            <View className="mb-6">
              <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">القاعة الدراسية</Text>
              {rooms.length === 0 ? (
                <View className="w-full border border-slate-800 rounded-xl bg-slate-900/50 p-4 items-center">
                  <Text className="text-slate-400 font-cairo text-xs">لا توجد قاعات متوفرة. يرجى إنشاء قاعة أولاً.</Text>
                </View>
              ) : (
                <>
                  <Pressable
                    onPress={() => { setShowRoomPicker(!showRoomPicker); setShowClassPicker(false); }}
                    className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 flex-row justify-between items-center"
                  >
                    <Text className="text-slate-500 font-cairo text-sm">▼</Text>
                    <View className="flex-row items-center gap-2">
                      <Text className="text-white font-cairo text-sm">
                        {rooms.find((r) => r.id === selectedRoomId)?.name || 'اختر قاعة...'}
                      </Text>
                      <Home size={14} color="#3b82f6" />
                    </View>
                  </Pressable>

                  {showRoomPicker && (
                    <View className="bg-slate-900 border border-slate-800 rounded-xl mt-2 max-h-48 overflow-hidden">
                      <ScrollView nestedScrollEnabled>
                        {rooms.map((room) => (
                          <Pressable
                            key={room.id}
                            onPress={() => {
                              setSelectedRoomId(room.id);
                              setShowRoomPicker(false);
                              setBookingError(null);
                            }}
                            className={`p-3 border-b border-slate-800/60 items-end ${
                              selectedRoomId === room.id ? 'bg-blue-600/10' : 'bg-transparent'
                            }`}
                          >
                            <Text className={`font-cairoBold text-xs ${selectedRoomId === room.id ? 'text-blue-400' : 'text-slate-200'}`}>
                              {room.name}
                            </Text>
                            <Text className="text-slate-400 font-cairo text-[10px] mt-0.5">السعة: {room.capacity} طالباً</Text>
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
                disabled={submitting || !selectedClassId || !selectedRoomId}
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
