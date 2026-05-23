import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  RefreshControl,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNetInfo } from '@react-native-community/netinfo';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { useAuthSession } from '../../src/hooks/useAuthSession';
import { GlassCard } from '../../src/components/GlassCard';
import { StatusBadge } from '../../src/components/StatusBadge';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { SearchBar } from '../../src/components/SearchBar';
import { BottomSheet } from '../../src/components/BottomSheet';
import {
  ChevronRight,
  ChevronLeft,
  Check,
  X,
  Lock,
  Plus,
  Users,
  AlertCircle,
  Undo2,
  Calendar,
  BookOpen,
} from 'lucide-react-native';

interface RosterStudent {
  student_id: string;
  student_name: string;
  student_phone: string | null;
  subscription_id: string | null;
  sessions_remaining: number | null;
  subscription_status: string | null;
  attendance_logs: {
    id: string;
    session_number: number;
    date: string;
    is_present: boolean;
  }[];
}

interface TeacherClass {
  id: string;
  name: string;
  color: string | null;
  subject?: { name: string } | null;
  studentCount?: number;
}

export default function AttendanceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const netInfo = useNetInfo();
  const isOffline = netInfo.isConnected === false;

  const teacherId = user?.id;
  const initialClassId = params.classId as string | undefined;

  // Selected Class State
  const [selectedClassId, setSelectedClassId] = useState<string | null>(initialClassId || null);
  const [classSearch, setClassSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Active Marking BottomSheet State
  const [activeMarking, setActiveMarking] = useState<{
    studentId: string;
    studentName: string;
    sessionNumber: number;
  } | null>(null);

  // Undo Toast State
  const [undoToast, setUndoToast] = useState<{
    visible: boolean;
    logId: string;
    studentName: string;
    sessionNumber: number;
  } | null>(null);

  // Client-Side Double Tap Spinner Lock Map
  const [markingStudentIds, setMarkingStudentIds] = useState<Record<string, boolean>>({});

  const undoTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (initialClassId) {
      setSelectedClassId(initialClassId);
    }
  }, [initialClassId]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  // Standardized Arabic Error Exception Parser
  const parseArabicError = (error: any): string => {
    const message = error?.message || '';
    const code = error?.code || '';

    if (code === 'ITC03' || message.includes('attendance_already_recorded')) {
      return 'لقد تم تسجيل الحضور لهذا الطالب اليوم بالفعل.';
    }
    if (code === 'ITC04' || message.includes('attendance_log_not_found')) {
      return 'لم يتم العثور على سجل الغياب المحدد.';
    }
    if (code === 'ITC05' || message.includes('not_authorized_to_undo')) {
      return 'غير مسموح لك بالتراجع عن تسجيل غياب أستاذ آخر.';
    }
    if (
      message.includes('payout') ||
      message.includes('paid') ||
      message.includes('Cannot delete attendance log')
    ) {
      return 'لا يمكن التراجع عن تسجيل الحضور. لقد تم صرف مستحقات هذه الحصة بالفعل للأستاذ.';
    }
    return 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.';
  };

  // Fetch Teacher Active Classes
  const {
    data: classes = [],
    isLoading: isLoadingClasses,
    error: errorClasses,
    refetch: refetchClasses,
  } = useQuery<TeacherClass[]>({
    queryKey: ['teacher_classes_roster', teacherId],
    enabled: !!teacherId,
    queryFn: async () => {
      const { data: classList, error } = await supabaseClient
        .from('classes')
        .select('*, subject:subjects(name)')
        .eq('teacher_id', teacherId)
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throw error;

      if (classList.length === 0) return [];

      const classIds = classList.map((c) => c.id);
      const { data: enrollData, error: enrollError } = await supabaseClient
        .from('student_classes')
        .select('class_id')
        .in('class_id', classIds);

      if (enrollError) throw enrollError;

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

  // Fetch Class Roster RPC
  const {
    data: roster = [],
    isLoading: isLoadingRoster,
    error: errorRoster,
    refetch: refetchRoster,
  } = useQuery<RosterStudent[]>({
    queryKey: ['class_roster', selectedClassId],
    enabled: !!selectedClassId,
    queryFn: async () => {
      const { data, error } = await supabaseClient.rpc('get_class_roster', {
        p_class_id: selectedClassId,
      });
      if (error) throw error;
      return data as RosterStudent[];
    },
  });

  const selectedClassDetails = useMemo(() => {
    return classes.find((c) => c.id === selectedClassId);
  }, [classes, selectedClassId]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (selectedClassId) {
        await refetchRoster();
      } else {
        await refetchClasses();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Mark Attendance Mutation with Optimistic updates
  const markAttendanceMutation = useMutation({
    mutationFn: async ({
      studentId,
      isPresent,
      studentName,
      sessionNumber,
    }: {
      studentId: string;
      isPresent: boolean;
      studentName: string;
      sessionNumber: number;
    }) => {
      const { data, error } = await supabaseClient.rpc('mark_student_attendance', {
        p_student_id: studentId,
        p_class_id: selectedClassId,
        p_is_present: isPresent,
        p_marked_by: teacherId,
      });

      if (error) throw error;
      return { logId: data, studentId, isPresent, studentName, sessionNumber };
    },
    onMutate: async ({ studentId, isPresent, sessionNumber }) => {
      // Set double-tap spinner lock
      setMarkingStudentIds((prev) => ({ ...prev, [studentId]: true }));

      // Cancel refetches so they don't overwrite optimistic UI
      await queryClient.cancelQueries({ queryKey: ['class_roster', selectedClassId] });

      // Snapshot the previous roster
      const previousRoster = queryClient.getQueryData(['class_roster', selectedClassId]);

      // Optimistically update the cache
      queryClient.setQueryData(
        ['class_roster', selectedClassId],
        (old: RosterStudent[] | undefined) => {
          if (!old) return old;
          return old.map((student) => {
            if (student.student_id === studentId) {
              const newLog = {
                id: 'temp-id-' + Date.now(),
                session_number: sessionNumber,
                date: new Date().toISOString().split('T')[0],
                is_present: isPresent,
              };

              const updatedLogs = [
                ...(student.attendance_logs || []).filter(
                  (l) => l.session_number !== sessionNumber
                ),
                newLog,
              ];

              return {
                ...student,
                sessions_remaining: Math.max(0, (student.sessions_remaining || 8) - 1),
                attendance_logs: updatedLogs,
              };
            }
            return student;
          });
        }
      );

      return { previousRoster };
    },
    onError: (err, variables, context) => {
      // Revert to snapshot on error
      if (context?.previousRoster) {
        queryClient.setQueryData(['class_roster', selectedClassId], context.previousRoster);
      }
      Alert.alert('خطأ في تسجيل الحضور', parseArabicError(err));
    },
    onSuccess: (data) => {
      // Trigger bottom 5-second undo toast
      setUndoToast({
        visible: true,
        logId: data.logId,
        studentName: data.studentName,
        sessionNumber: data.sessionNumber,
      });

      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      undoTimerRef.current = setTimeout(() => {
        setUndoToast(null);
      }, 5000);
    },
    onSettled: (data, error, variables) => {
      // Release spinner lock
      setMarkingStudentIds((prev) => ({ ...prev, [variables.studentId]: false }));
      queryClient.invalidateQueries({ queryKey: ['class_roster', selectedClassId] });
    },
  });

  // Undo Attendance Mutation with Optimistic updates
  const undoAttendanceMutation = useMutation({
    mutationFn: async ({ logId }: { logId: string; studentId: string }) => {
      const { error } = await supabaseClient.rpc('undo_student_attendance', {
        p_log_id: logId,
        p_teacher_id: teacherId,
      });

      if (error) throw error;
      return { logId };
    },
    onMutate: async ({ studentId }) => {
      // Lock student card spinner
      setMarkingStudentIds((prev) => ({ ...prev, [studentId]: true }));

      // Cancel refetches
      await queryClient.cancelQueries({ queryKey: ['class_roster', selectedClassId] });

      // Snapshot the previous roster
      const previousRoster = queryClient.getQueryData(['class_roster', selectedClassId]);

      return { previousRoster };
    },
    onError: (err, variables, context) => {
      // Revert to snapshot on error
      if (context?.previousRoster) {
        queryClient.setQueryData(['class_roster', selectedClassId], context.previousRoster);
      }
      Alert.alert('خطأ في التراجع', parseArabicError(err));
    },
    onSuccess: () => {
      setUndoToast(null);
    },
    onSettled: (data, error, variables) => {
      // Release spinner lock
      setMarkingStudentIds((prev) => ({ ...prev, [variables.studentId]: false }));
      queryClient.invalidateQueries({ queryKey: ['class_roster', selectedClassId] });
    },
  });

  const handleMark = (studentId: string, isPresent: boolean, studentName: string, sessionNumber: number) => {
    if (isOffline) {
      Alert.alert('خطأ في الاتصال', 'أنت غير متصل بالإنترنت. يرجى الاتصال لتسجيل الغياب.');
      return;
    }
    setActiveMarking(null);
    markAttendanceMutation.mutate({ studentId, isPresent, studentName, sessionNumber });
  };

  const handleUndo = (logId: string, studentId: string) => {
    if (isOffline) {
      Alert.alert('خطأ في الاتصال', 'أنت غير متصل بالإنترنت. يرجى الاتصال للتراجع.');
      return;
    }
    undoAttendanceMutation.mutate({ logId, studentId });
  };

  const confirmUndo = (logId: string, studentId: string, studentName: string, sessionNumber: number) => {
    Alert.alert(
      'تراجع عن تسجيل الحضور',
      `هل تريد التراجع عن تسجيل حضور الحصة رقم ${sessionNumber} للطالب ${studentName}؟`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'تراجع',
          style: 'destructive',
          onPress: () => handleUndo(logId, studentId),
        },
      ],
      { cancelable: true }
    );
  };

  // Filter Classes
  const filteredClasses = useMemo(() => {
    return classes.filter(
      (c) =>
        c.name.toLowerCase().includes(classSearch.toLowerCase()) ||
        c.subject?.name?.toLowerCase().includes(classSearch.toLowerCase())
    );
  }, [classes, classSearch]);

  // Filter Students
  const filteredRoster = useMemo(() => {
    return roster.filter((student) =>
      student.student_name.toLowerCase().includes(studentSearch.toLowerCase())
    );
  }, [roster, studentSearch]);

  const formatTime = (timeStr: string) => {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    return `${parts[0]}:${parts[1]}`;
  };

  const renderClassItem = ({ item }: { item: TeacherClass }) => (
    <Pressable onPress={() => setSelectedClassId(item.id)} className="active:opacity-90 mb-4">
      <GlassCard intensity="medium" className="border border-slate-800/80">
        <View className="flex-row items-center justify-between">
          <ChevronLeft size={20} color="#94a3b8" />
          <View className="items-end flex-1 pr-4">
            <View className="flex-row items-center gap-2 mb-1 justify-end">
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
            <View className="flex-row items-center gap-1.5 justify-end">
              <Text className="text-slate-300 font-cairo text-xs">
                {item.studentCount || 0} طالب
              </Text>
              <Users size={14} color="#64748b" />
            </View>
          </View>
        </View>
      </GlassCard>
    </Pressable>
  );

  const renderStudentItem = ({ item: student }: { item: RosterStudent }) => {
    const logs = student.attendance_logs || [];
    const isLocked = !student.subscription_id || student.sessions_remaining === 0;

    // Calculate next unmarked session index: 1-8
    const nextSessionIndex = logs.length > 0 ? Math.max(...logs.map((l) => l.session_number)) + 1 : 1;

    const isMarkingLoading = markingStudentIds[student.student_id];

    return (
      <GlassCard intensity="medium" className="mb-4 border border-slate-800/80 p-4 relative">
        {/* Loading Spinner Lock */}
        {isMarkingLoading && (
          <View className="absolute inset-0 bg-slate-950/70 rounded-2xl justify-center items-center z-50">
            <ActivityIndicator size="small" color="#ea580c" />
          </View>
        )}

        {/* Student Information Header */}
        <View className="flex-row justify-between items-start mb-4">
          <View className="items-start">
            {isLocked ? (
              <StatusBadge status="error" label="يجب الدفع" />
            ) : (
              <View className="bg-slate-800/80 px-2.5 py-1 rounded-lg">
                <Text className="text-slate-300 font-cairoBold text-xs">
                  باقي: {student.sessions_remaining} حصص
                </Text>
              </View>
            )}
          </View>
          
          <View className="items-end flex-1 pl-4">
            <Text className="text-white font-cairoBold text-base text-right">
              {student.student_name}
            </Text>
            {student.student_phone && (
              <Text className="text-slate-500 font-cairo text-xs text-right mt-0.5">
                {student.student_phone}
              </Text>
            )}
          </View>
        </View>

        {/* Locked warning banner */}
        {isLocked && (
          <View className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4 items-center">
            <Text className="text-red-400 font-cairoBold text-xs text-center">
              لا يوجد اشتراك نشط. يرجى التوجيه لمكتب التسجيل.
            </Text>
          </View>
        )}

        {/* 8-Session Attendance Visual Grid */}
        <View className="flex-row justify-between items-center w-full px-1">
          {Array.from({ length: 8 }).map((_, idx) => {
            const sessionNum = idx + 1;
            const log = logs.find((l) => l.session_number === sessionNum);
            
            if (log) {
              // Marked Present / Absent
              return (
                <Pressable
                  key={sessionNum}
                  disabled={isLocked || isMarkingLoading}
                  onPress={() => confirmUndo(log.id, student.student_id, student.student_name, sessionNum)}
                  className={`w-9 h-9 rounded-full justify-center items-center border active:scale-95 ${
                    log.is_present
                      ? 'bg-orange-600 border-orange-500 shadow-lg shadow-orange-600/30'
                      : 'bg-rose-600 border-rose-500 shadow-lg shadow-rose-600/30'
                  }`}
                >
                  {log.is_present ? (
                    <Check size={14} color="white" strokeWidth={3} />
                  ) : (
                    <X size={14} color="white" strokeWidth={3} />
                  )}
                  <Text className="absolute -bottom-5 text-[8px] font-cairo text-slate-500">
                    {sessionNum}
                  </Text>
                </Pressable>
              );
            } else if (sessionNum === nextSessionIndex && !isLocked) {
              // Next Action slot
              return (
                <Pressable
                  key={sessionNum}
                  disabled={isMarkingLoading}
                  onPress={() =>
                    setActiveMarking({
                      studentId: student.student_id,
                      studentName: student.student_name,
                      sessionNumber: sessionNum,
                    })
                  }
                  className="w-9 h-9 rounded-full justify-center items-center border border-dashed border-sky-400/80 bg-sky-950/20 active:scale-95 animate-pulse"
                >
                  <Plus size={14} color="#38bdf8" strokeWidth={2.5} />
                  <Text className="absolute -bottom-5 text-[8px] font-cairoBold text-sky-400">
                    {sessionNum}
                  </Text>
                </Pressable>
              );
            } else {
              // Future locked slot
              return (
                <View
                  key={sessionNum}
                  className="w-9 h-9 rounded-full justify-center items-center bg-slate-900 border border-slate-800/80 opacity-40"
                >
                  <Lock size={10} color="#64748b" />
                  <Text className="absolute -bottom-5 text-[8px] font-cairo text-slate-600">
                    {sessionNum}
                  </Text>
                </View>
              );
            }
          })}
        </View>
        <View style={{ height: 16 }} />
      </GlassCard>
    );
  };

  return (
    <View className="flex-1 bg-slate-950 px-6 pt-6 relative">
      {/* Offline Banner */}
      <OfflineBanner />

      {/* 1. Class Selection Page */}
      {!selectedClassId ? (
        <View className="flex-1">
          {/* Header */}
          <View className="mb-6 items-end">
            <Text className="text-slate-400 font-cairo text-xs">أفواج التدريس</Text>
            <Text className="text-white font-cairoBold text-2xl mt-0.5">تسجيل حضور الطلاب</Text>
          </View>

          {/* SearchBar */}
          <View className="mb-6">
            <SearchBar
              value={classSearch}
              onChangeText={setClassSearch}
              placeholder="البحث عن فوج..."
            />
          </View>

          {/* List of classes */}
          {isLoadingClasses ? (
            <View className="flex-1 gap-4">
              <LoadingSkeleton variant="text" width="100%" height={80} />
              <LoadingSkeleton variant="text" width="100%" height={80} />
            </View>
          ) : errorClasses ? (
            <ErrorBanner message="فشل تحميل قائمة الأفواج." onRetry={refetchClasses} />
          ) : filteredClasses.length === 0 ? (
            <View className="flex-1 justify-center items-center">
              <BookOpen size={48} color="#64748b" className="mb-4" />
              <Text className="text-slate-400 font-cairoBold text-lg text-center">لا توجد أفواج مطابقة</Text>
            </View>
          ) : (
            <FlatList
              data={filteredClasses}
              keyExtractor={(item) => item.id}
              renderItem={renderClassItem}
              contentContainerStyle={{ paddingBottom: 100 }}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor="#ea580c" />
              }
            />
          )}
        </View>
      ) : (
        /* 2. Class Roster Ledger Page */
        <View className="flex-1">
          {/* Master Roster Header */}
          <View className="flex-row justify-between items-center mb-4">
            <Pressable
              onPress={() => setSelectedClassId(null)}
              style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.96 : 1 }] }]}
              className="p-2 bg-slate-900 border border-slate-800 rounded-xl flex-row gap-1.5 items-center active:opacity-75"
            >
              <Text className="text-slate-300 font-cairoBold text-xs">تغيير الفوج</Text>
              <ChevronRight size={16} color="#94a3b8" />
            </Pressable>

            <View className="items-end flex-1 pl-4">
              <View className="flex-row items-center gap-2 justify-end">
                <Text className="text-white font-cairoBold text-lg text-right">
                  {selectedClassDetails?.name || 'دفتر الحضور'}
                </Text>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: selectedClassDetails?.color || '#ea580c',
                  }}
                />
              </View>
              <Text className="text-slate-400 font-cairo text-xs text-right mt-0.5">
                {selectedClassDetails?.subject?.name || ''}
              </Text>
            </View>
          </View>

          {/* Subtitle Policy Nudge */}
          <View className="bg-orange-500/10 border border-orange-500/20 rounded-xl px-4 py-2.5 mb-6 flex-row gap-2 items-center justify-end">
            <Text className="text-orange-400 font-cairo text-xs text-right flex-1">
              التسجيل كغائب يخصم حصة من الاشتراك
            </Text>
            <AlertCircle size={14} color="#f97316" />
          </View>

          {/* Search Students Roster */}
          <View className="mb-4">
            <SearchBar
              value={studentSearch}
              onChangeText={setStudentSearch}
              placeholder="البحث عن طالب..."
            />
          </View>

          {/* Students List */}
          {isLoadingRoster ? (
            <View className="flex-1 gap-4">
              <LoadingSkeleton variant="text" width="100%" height={100} />
              <LoadingSkeleton variant="text" width="100%" height={100} />
            </View>
          ) : errorRoster ? (
            <ErrorBanner message="فشل تحميل قائمة الطلاب لهذا الفوج." onRetry={refetchRoster} />
          ) : filteredRoster.length === 0 ? (
            <View className="flex-1 justify-center items-center py-12">
              <Users size={48} color="#64748b" className="mb-4" />
              <Text className="text-slate-400 font-cairoBold text-lg text-center">
                {studentSearch ? 'لا يوجد طلاب مطابقون للبحث' : 'لا يوجد طلاب مسجلون في هذا الفوج'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredRoster}
              keyExtractor={(item) => item.student_id}
              renderItem={renderStudentItem}
              contentContainerStyle={{ paddingBottom: 120 }}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor="#ea580c" />
              }
            />
          )}
        </View>
      )}

      {/* Interactive Marking Drawer (BottomSheet) */}
      <BottomSheet
        isOpen={activeMarking !== null}
        onClose={() => setActiveMarking(null)}
        title="تسجيل حضور الحصة"
      >
        {activeMarking && (
          <View className="items-center py-2">
            <Text className="text-slate-400 font-cairo text-sm text-center mb-1">
              أنت بصدد تسجيل حضور الحصة رقم {activeMarking.sessionNumber}
            </Text>
            <Text className="text-slate-800 dark:text-slate-100 font-cairoBold text-lg text-center mb-6">
              {activeMarking.studentName}
            </Text>

            {/* PRESENT BUTTON */}
            <Pressable
              onPress={() =>
                handleMark(
                  activeMarking.studentId,
                  true,
                  activeMarking.studentName,
                  activeMarking.sessionNumber
                )
              }
              className="w-full bg-orange-600 active:bg-orange-700 py-3.5 rounded-xl flex-row justify-center items-center gap-2 mb-3 shadow-lg shadow-orange-600/20"
            >
              <Text className="text-white font-cairoBold text-sm">تسجيل حضور الطالب (حاضر)</Text>
              <Check size={16} color="white" strokeWidth={3} />
            </Pressable>

            {/* ABSENT BUTTON */}
            <Pressable
              onPress={() =>
                handleMark(
                  activeMarking.studentId,
                  false,
                  activeMarking.studentName,
                  activeMarking.sessionNumber
                )
              }
              className="w-full bg-rose-600 active:bg-rose-700 py-3.5 rounded-xl flex-row justify-center items-center gap-2 mb-4 shadow-lg shadow-rose-600/20"
            >
              <Text className="text-white font-cairoBold text-sm">تسجيل غياب الطالب (غائب)</Text>
              <X size={16} color="white" strokeWidth={3} />
            </Pressable>

            {/* Policy disclaimer */}
            <Text className="text-slate-500 font-cairo text-[10px] text-center mb-4">
              ملاحظة: التسجيل كغائب يخصم حصة من الاشتراك
            </Text>

            {/* Cancel Button */}
            <Pressable
              onPress={() => setActiveMarking(null)}
              className="w-full py-3 rounded-xl border border-slate-200 dark:border-slate-800 items-center active:bg-slate-100 dark:active:bg-slate-800"
            >
              <Text className="text-slate-500 dark:text-slate-400 font-cairoBold text-sm">إلغاء</Text>
            </Pressable>
          </View>
        )}
      </BottomSheet>

      {/* Floating 5-Second Undo Toast */}
      {undoToast?.visible && (
        <View className="absolute bottom-6 left-6 right-6 z-50">
          <GlassCard intensity="high" className="flex-row items-center justify-between border-orange-500/30 px-5 py-3 shadow-xl">
            <Pressable
              onPress={() => handleUndo(undoToast.logId, roster.find(s => s.student_name === undoToast.studentName)?.student_id || '')}
              style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.96 : 1 }] }]}
              className="flex-row gap-1.5 items-center px-3 py-1.5 bg-orange-600 rounded-lg active:opacity-75"
            >
              <Text className="text-white font-cairoBold text-xs">تراجع</Text>
              <Undo2 size={12} color="white" />
            </Pressable>
            <Text className="text-white font-cairo text-xs text-right">
              تم تسجيل حضور الطالب {undoToast.studentName} بنجاح
            </Text>
          </GlassCard>
        </View>
      )}
    </View>
  );
}
