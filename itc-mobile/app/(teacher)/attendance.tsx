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
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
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

interface RosterSubscription {
  id: string;
  sessions_remaining: number;
  status: string;
  created_at: string;
  is_paid: boolean;
  payout_status: string | null;
  attendance_logs: {
    id: string;
    session_number: number;
    date: string;
    is_present: boolean;
  }[];
}

interface RosterStudent {
  student_id: string;
  student_name: string;
  student_phone: string | null;
  subscription_id: string | null;
  sessions_remaining: number | null;
  subscription_status: string | null;
  is_paid: boolean;
  payout_status: string | null;
  attendance_logs: {
    id: string;
    session_number: number;
    date: string;
    is_present: boolean;
  }[];
  subscriptions?: RosterSubscription[];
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

  // Selected subscription history cycle map per student
  const [selectedSubscriptionIds, setSelectedSubscriptionIds] = useState<Record<string, string>>({});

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

  // Selected Log Details BottomSheet State
  const [selectedLogDetails, setSelectedLogDetails] = useState<{
    studentId: string;
    studentName: string;
    sessionNumber: number;
    date: string;
    isPresent: boolean;
    logId: string;
  } | null>(null);

  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Realtime subscription to dynamic student roster, subscription, and attendance changes
  useEffect(() => {
    if (!selectedClassId) return;

    const channel = supabaseClient
      .channel(`roster-class-${selectedClassId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_subscriptions'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['class_roster', selectedClassId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance_logs'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['class_roster', selectedClassId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_classes'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['class_roster', selectedClassId] });
          refetchClasses(); // also refresh class counts!
        }
      )
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [selectedClassId, queryClient]);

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

  useFocusEffect(
    React.useCallback(() => {
      refetchClasses();
      if (selectedClassId) {
        refetchRoster();
      }
    }, [refetchClasses, refetchRoster, selectedClassId])
  );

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
              // New cycle: student finished 8 sessions, teacher is starting a fresh subscription
              const isNewCycle = sessionNumber === 1 && student.sessions_remaining === 0;

              const newLog = {
                id: 'temp-id-' + Date.now(),
                session_number: sessionNumber,
                date: new Date().toISOString().split('T')[0],
                is_present: isPresent,
              };

              if (isNewCycle) {
                // Reset to fresh subscription — backend creates a new one
                const newTempSub: RosterSubscription = {
                  id: 'temp-sub-id-' + Date.now(),
                  sessions_remaining: 7,
                  status: 'active',
                  created_at: new Date().toISOString(),
                  is_paid: false,
                  payout_status: null,
                  attendance_logs: [newLog],
                };
                return {
                  ...student,
                  sessions_remaining: 7, // 8 - 1 (just marked)
                  subscription_status: 'active',
                  is_paid: false,
                  payout_status: null,
                  attendance_logs: [newLog],
                  subscriptions: [newTempSub, ...(student.subscriptions || [])],
                };
              }

              const updatedLogs = [
                ...(student.attendance_logs || []).filter(
                  (l) => l.session_number !== sessionNumber
                ),
                newLog,
              ];

              const updatedSubscriptions = (student.subscriptions || []).map((sub, index) => {
                if (index === 0) { // update the latest/active subscription
                  return {
                    ...sub,
                    sessions_remaining: Math.max(0, (sub.sessions_remaining || 8) - 1),
                    attendance_logs: [
                      ...(sub.attendance_logs || []).filter((l) => l.session_number !== sessionNumber),
                      newLog
                    ]
                  };
                }
                return sub;
              });

              return {
                ...student,
                sessions_remaining: Math.max(0, (student.sessions_remaining || 8) - 1),
                attendance_logs: updatedLogs,
                subscriptions: updatedSubscriptions,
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

  const formatDateArabic = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const year = parseInt(parts[0], 10);
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      
      const monthsArabic = [
        'جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان',
        'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
      ];
      const month = monthsArabic[monthIdx];
      return `${day} ${month} ${year}`;
    } catch (e) {
      return dateStr;
    }
  };

  const renderClassItem = ({ item }: { item: TeacherClass }) => (
    <Pressable
      onPress={() => setSelectedClassId(item.id)}
      className="mb-4"
      style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}
    >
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
    const studentSubscriptions = student.subscriptions || [];
    const selectedSubId = selectedSubscriptionIds[student.student_id] || student.subscription_id;
    const activeSub = studentSubscriptions.find((s) => s.id === selectedSubId) || studentSubscriptions[0];

    const logs = activeSub ? (activeSub.attendance_logs || []) : (student.attendance_logs || []);
    const sessionsRemaining = activeSub ? activeSub.sessions_remaining : (student.sessions_remaining ?? 8);
    const subStatus = activeSub ? activeSub.status : student.subscription_status;
    const isPaid = activeSub ? activeSub.is_paid : student.is_paid;
    const payoutStatus = activeSub ? activeSub.payout_status : student.payout_status;

    const isLocked = sessionsRemaining === 0;

    // Calculate next unmarked session index: 1-8
    const nextSessionIndex = logs.length > 0 ? Math.max(...logs.map((l) => l.session_number)) + 1 : 1;

    const isMarkingLoading = markingStudentIds[student.student_id];
    const currentIndex = activeSub ? studentSubscriptions.findIndex((s) => s.id === activeSub.id) : 0;
    const isViewingLatest = currentIndex === 0;

    // Color frame evaluation
    let cardStyle: any = {
      borderColor: 'rgba(30, 41, 59, 0.8)',
    };
    
    if (!isPaid) {
      cardStyle = {
        borderColor: 'rgba(239, 68, 68, 0.4)',
        shadowColor: '#ef4444',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 3,
      };
    } else {
      if (payoutStatus === 'paid') {
        cardStyle = {
          borderColor: 'rgba(16, 185, 129, 0.4)',
          shadowColor: '#10b981',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 6,
          elevation: 3,
        };
      } else {
        cardStyle = {
          borderColor: 'rgba(245, 158, 11, 0.4)',
          shadowColor: '#f59e0b',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 6,
          elevation: 3,
        };
      }
    }

    return (
      <GlassCard intensity="medium" className="mb-4 border p-4 relative" style={cardStyle}>
        {/* Loading Spinner Lock */}
        {isMarkingLoading && (
          <View className="absolute inset-0 bg-slate-950/70 rounded-2xl justify-center items-center z-50">
            <ActivityIndicator size="small" color="#ea580c" />
          </View>
        )}

        {/* Cycle History Selector */}
        {studentSubscriptions.length > 1 && (
          <View className="flex-row justify-between items-center bg-slate-950/60 border border-slate-900 rounded-xl px-3 py-1.5 mb-3.5">
            <Pressable
              onPress={() => {
                if (currentIndex < studentSubscriptions.length - 1) {
                  setSelectedSubscriptionIds(prev => ({
                    ...prev,
                    [student.student_id]: studentSubscriptions[currentIndex + 1].id
                  }));
                }
              }}
              disabled={currentIndex === studentSubscriptions.length - 1}
              className={`p-1 ${currentIndex === studentSubscriptions.length - 1 ? 'opacity-20' : 'active:opacity-60'}`}
            >
              <ChevronRight size={16} color="#94a3b8" />
            </Pressable>

            <Text className="text-slate-400 font-cairoBold text-xs">
              الشهر {studentSubscriptions.length - currentIndex}
              {currentIndex === 0 && ' (الحالي)'}
            </Text>

            <Pressable
              onPress={() => {
                if (currentIndex > 0) {
                  setSelectedSubscriptionIds(prev => ({
                    ...prev,
                    [student.student_id]: studentSubscriptions[currentIndex - 1].id
                  }));
                }
              }}
              disabled={currentIndex === 0}
              className={`p-1 ${currentIndex === 0 ? 'opacity-20' : 'active:opacity-60'}`}
            >
              <ChevronLeft size={16} color="#94a3b8" />
            </Pressable>
          </View>
        )}

        {/* Student Information Header */}
        <View className="flex-row justify-between items-start mb-4">
          <View className="items-start">
            {!isPaid ? (
              activeSub === undefined ? (
                <StatusBadge status="error" label="غير مسجل (يجب الدفع)" />
              ) : sessionsRemaining === 0 ? (
                <StatusBadge status="error" label="مكتمل (لم يدفع)" />
              ) : (
                <StatusBadge status="error" label="نشط (لم يدفع)" />
              )
            ) : (
              <View className="flex-row items-center gap-1.5 flex-wrap">
                {sessionsRemaining === 0 ? (
                  payoutStatus === 'paid' ? (
                    <StatusBadge status="success" label="مكتمل (تم الصرف)" />
                  ) : (
                    <StatusBadge status="warning" label="مكتمل (بانتظار الصرف)" />
                  )
                ) : (
                  <View className="bg-slate-800/80 px-2.5 py-1 rounded-lg">
                    <Text className="text-slate-300 font-cairoBold text-xs">
                      باقي: {sessionsRemaining} حصص
                    </Text>
                  </View>
                )}
                {payoutStatus === 'paid' ? (
                  <StatusBadge status="success" label="مدفوع (مصفى)" />
                ) : (
                  <StatusBadge status="warning" label="مدفوع (معلق)" />
                )}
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
        {!isPaid && (
          <View className="bg-red-500/5 border border-red-500/15 rounded-xl px-4 py-2.5 mb-4 items-center">
            <Text className="text-red-400 font-cairoBold text-[11px] text-center">
              الطالب لم يسدد الاشتراك بعد. يرجى التوجيه للتسجيل والدفع.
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
                  disabled={isMarkingLoading}
                  onPress={() => setSelectedLogDetails({
                    studentId: student.student_id,
                    studentName: student.student_name,
                    sessionNumber: sessionNum,
                    date: log.date,
                    isPresent: log.is_present,
                    logId: log.id
                  })}
                  className="w-9 h-9 rounded-full justify-center items-center border"
                  style={({ pressed }) => [
                    { transform: [{ scale: pressed ? 0.95 : 1 }] },
                    log.is_present
                      ? {
                          backgroundColor: '#ea580c',
                          borderColor: '#f97316',
                          shadowColor: '#ea580c',
                          shadowOffset: { width: 0, height: 3 },
                          shadowOpacity: 0.25,
                          shadowRadius: 4,
                          elevation: 2,
                        }
                      : {
                          backgroundColor: '#e11d48',
                          borderColor: '#f43f5e',
                          shadowColor: '#e11d48',
                          shadowOffset: { width: 0, height: 3 },
                          shadowOpacity: 0.25,
                          shadowRadius: 4,
                          elevation: 2,
                        }
                  ]}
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
                  className="w-9 h-9 rounded-full justify-center items-center border border-dashed"
                  style={({ pressed }) => [
                    {
                      borderColor: 'rgba(56, 189, 248, 0.8)',
                      backgroundColor: 'rgba(8, 47, 73, 0.2)',
                      transform: [{ scale: pressed ? 0.95 : 1 }]
                    }
                  ]}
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
                  className="w-9 h-9 rounded-full justify-center items-center bg-slate-900 border"
                  style={{ borderColor: 'rgba(30, 41, 59, 0.8)', opacity: 0.4 }}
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

        {sessionsRemaining === 0 && isViewingLatest && (
          <Pressable
            disabled={isMarkingLoading}
            onPress={() =>
              setActiveMarking({
                studentId: student.student_id,
                studentName: student.student_name,
                sessionNumber: 1,
              })
            }
            className="w-full border border-dashed py-2.5 rounded-xl flex-row justify-center items-center gap-2"
            style={({ pressed }) => [
              {
                borderColor: '#38bdf8',
                backgroundColor: 'rgba(8, 47, 73, 0.2)',
                transform: [{ scale: pressed ? 0.95 : 1 }]
              }
            ]}
          >
            <Plus size={14} color="#38bdf8" strokeWidth={2.5} />
            <Text className="text-sky-400 font-cairoBold text-xs">تسجيل حصة في شهر جديد</Text>
          </Pressable>
        )}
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
              style={({ pressed }) => [
                { transform: [{ scale: pressed ? 0.96 : 1 }], opacity: pressed ? 0.75 : 1 }
              ]}
              className="p-2 bg-slate-900 border border-slate-800 rounded-xl flex-row gap-1.5 items-center"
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
              {(() => {
                const s = roster.find((x) => x.student_id === activeMarking.studentId);
                const isNew = activeMarking.sessionNumber === 1 && s && s.sessions_remaining === 0;
                return isNew 
                  ? "أنت بصدد بدء شهر جديد وتسجيل حضور الحصة الأولى"
                  : `أنت بصدد تسجيل حضور الحصة رقم ${activeMarking.sessionNumber}`;
              })()}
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
              className="w-full py-3.5 rounded-xl flex-row justify-center items-center gap-2 mb-3"
              style={({ pressed }) => [
                {
                  backgroundColor: pressed ? '#c2410c' : '#ea580c',
                  shadowColor: '#ea580c',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 6,
                  elevation: 3
                }
              ]}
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
              className="w-full py-3.5 rounded-xl flex-row justify-center items-center gap-2 mb-4"
              style={({ pressed }) => [
                {
                  backgroundColor: pressed ? '#be123c' : '#e11d48',
                  shadowColor: '#e11d48',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 6,
                  elevation: 3
                }
              ]}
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
              className="w-full py-3 rounded-xl border border-slate-200 dark:border-slate-800 items-center"
              style={({ pressed }) => [
                pressed ? { backgroundColor: 'rgba(100, 116, 139, 0.12)' } : {}
              ]}
            >
              <Text className="text-slate-500 dark:text-slate-400 font-cairoBold text-sm">إلغاء</Text>
            </Pressable>
          </View>
        )}
      </BottomSheet>

      {/* Session Log Details BottomSheet */}
      <BottomSheet
        isOpen={selectedLogDetails !== null}
        onClose={() => setSelectedLogDetails(null)}
        title="تفاصيل الحصة الدراسية"
      >
        {selectedLogDetails && (
          <View className="items-center py-2">
            <Text className="text-slate-400 font-cairo text-sm text-center mb-1">
              تفاصيل حضور الحصة رقم {selectedLogDetails.sessionNumber}
            </Text>
            <Text className="text-slate-800 dark:text-slate-100 font-cairoBold text-lg text-center mb-4">
              {selectedLogDetails.studentName}
            </Text>

            <View className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 mb-6 items-end gap-2.5">
              <View className="flex-row justify-end items-center gap-2">
                <Text className="text-white font-cairoBold text-sm">
                  {formatDateArabic(selectedLogDetails.date)}
                </Text>
                <Text className="text-slate-400 font-cairo text-xs">تاريخ الحصة:</Text>
              </View>
              <View className="flex-row justify-end items-center gap-2">
                <Text className={`font-cairoBold text-sm ${selectedLogDetails.isPresent ? 'text-orange-500' : 'text-rose-500'}`}>
                  {selectedLogDetails.isPresent ? 'حاضر (تم خصم حصة)' : 'غائب (تم خصم حصة)'}
                </Text>
                <Text className="text-slate-400 font-cairo text-xs">الحالة:</Text>
              </View>
            </View>

            {/* UNDO BUTTON */}
            <Pressable
              onPress={() => {
                const logId = selectedLogDetails.logId;
                const studentId = selectedLogDetails.studentId;
                const studentName = selectedLogDetails.studentName;
                const sessionNumber = selectedLogDetails.sessionNumber;
                setSelectedLogDetails(null);
                confirmUndo(logId, studentId, studentName, sessionNumber);
              }}
              className="w-full py-3.5 rounded-xl flex-row justify-center items-center gap-2 mb-3"
              style={({ pressed }) => [
                {
                  backgroundColor: pressed ? '#be123c' : '#e11d48',
                  shadowColor: '#e11d48',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 6,
                  elevation: 3
                }
              ]}
            >
              <Text className="text-white font-cairoBold text-sm">التراجع عن تسجيل هذه الحصة (حذف)</Text>
              <Undo2 size={16} color="white" />
            </Pressable>

            {/* Close Button */}
            <Pressable
              onPress={() => setSelectedLogDetails(null)}
              className="w-full py-3 rounded-xl border border-slate-200 dark:border-slate-800 items-center"
              style={({ pressed }) => [
                pressed ? { backgroundColor: 'rgba(100, 116, 139, 0.12)' } : {}
              ]}
            >
              <Text className="text-slate-500 dark:text-slate-400 font-cairoBold text-sm">إغلاق</Text>
            </Pressable>
          </View>
        )}
      </BottomSheet>

      {/* Floating 5-Second Undo Toast */}
      {undoToast?.visible && (
        <View className="absolute bottom-6 left-6 right-6 z-50">
          <GlassCard 
            intensity="high" 
            className="flex-row items-center justify-between gap-4 border px-4 py-3" 
            style={{ 
              borderColor: 'rgba(249, 115, 22, 0.3)', 
              shadowColor: '#000000', 
              shadowOffset: { width: 0, height: 10 }, 
              shadowOpacity: 0.3, 
              shadowRadius: 20, 
              elevation: 10 
            }}
          >
            <View className="flex-1 justify-center">
              <Text className="text-white font-cairo text-xs text-right leading-5">
                تم تسجيل حضور الطالب {undoToast.studentName} بنجاح
              </Text>
            </View>
            <Pressable
              onPress={() => handleUndo(undoToast.logId, roster.find(s => s.student_name === undoToast.studentName)?.student_id || '')}
              style={({ pressed }) => [
                { transform: [{ scale: pressed ? 0.96 : 1 }], opacity: pressed ? 0.75 : 1 }
              ]}
              className="flex-row gap-1.5 items-center px-3 py-1.5 bg-orange-600 rounded-lg flex-shrink-0"
            >
              <Text className="text-white font-cairoBold text-xs">تراجع</Text>
              <Undo2 size={12} color="white" />
            </Pressable>
          </GlassCard>
        </View>
      )}
    </View>
  );
}
