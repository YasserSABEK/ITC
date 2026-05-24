import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { useAuthSession } from '../../src/hooks/useAuthSession';
import { GlassCard } from '../../src/components/GlassCard';
import { StatusBadge } from '../../src/components/StatusBadge';
import { EmptyState } from '../../src/components/EmptyState';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import { BottomSheet } from '../../src/components/BottomSheet';
import {
  Users,
  Award,
  Calendar,
  CheckCircle,
  Clock,
  TrendingUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react-native';

interface DashboardStats {
  activeStudents: number;
  activeTeachers: number;
  weeklyAttendance: number;
  dailyRevenue: number;
  monthlyRevenue: number;
}

interface PayoutItem {
  id: string;
  teacher_id: string;
  class_id: string;
  student_id: string;
  subscription_id: string;
  amount: number;
  status: 'pending' | 'paid';
  paid_at: string | null;
  paid_by: string | null;
  created_at: string;
  teacher?: { full_name: string } | null;
  student?: { full_name: string } | null;
  class?: { name: string } | null;
}

interface GroupedTeacher {
  teacherId: string;
  teacherName: string;
  totalAmount: number;
  items: PayoutItem[];
}

export default function PayoutsScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuthSession();

  // Status Tab selection
  const [selectedStatus, setSelectedStatus] = useState<'pending' | 'paid'>('pending');

  // Bottom Sheet state
  const [selectedTeacherForDetails, setSelectedTeacherForDetails] = useState<GroupedTeacher | null>(null);
  const [checkedItemIds, setCheckedItemIds] = useState<Record<string, boolean>>({});

  // When selected teacher changes, pre-check all items
  useEffect(() => {
    if (selectedTeacherForDetails) {
      const initialChecks: Record<string, boolean> = {};
      selectedTeacherForDetails.items.forEach((item) => {
        initialChecks[item.id] = true;
      });
      setCheckedItemIds(initialChecks);
    } else {
      setCheckedItemIds({});
    }
  }, [selectedTeacherForDetails]);

  // Toggle individual item check
  const handleToggleCheck = (id: string) => {
    setCheckedItemIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Select/Unselect All
  const isAllChecked = useMemo(() => {
    if (!selectedTeacherForDetails) return false;
    return selectedTeacherForDetails.items.every((item) => checkedItemIds[item.id]);
  }, [selectedTeacherForDetails, checkedItemIds]);

  const handleToggleSelectAll = () => {
    if (!selectedTeacherForDetails) return;
    const nextVal = !isAllChecked;
    const nextChecks: Record<string, boolean> = {};
    selectedTeacherForDetails.items.forEach((item) => {
      nextChecks[item.id] = nextVal;
    });
    setCheckedItemIds(nextChecks);
  };

  // Calculate current running total of checked items
  const checkedTotal = useMemo(() => {
    if (!selectedTeacherForDetails) return 0;
    return selectedTeacherForDetails.items.reduce((sum, item) => {
      return sum + (checkedItemIds[item.id] ? item.amount : 0);
    }, 0);
  }, [selectedTeacherForDetails, checkedItemIds]);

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

  // Query: Fetch dashboard overview stats
  const { data: stats, isLoading: isLoadingStats, error: errorStats, refetch: refetchStats } = useQuery<DashboardStats>({
    queryKey: ['dashboard_stats'],
    queryFn: async () => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const startOfMonth = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const [
        { count: studentCount },
        { count: teacherCount },
        { count: attendanceCount },
        { data: todayPayments },
        { data: monthPayments }
      ] = await Promise.all([
        supabaseClient.from('users').select('id', { count: 'exact', head: true }).eq('role', 'student').eq('is_active', true),
        supabaseClient.from('users').select('id', { count: 'exact', head: true }).eq('role', 'teacher').eq('is_active', true),
        supabaseClient.from('attendance_logs').select('id', { count: 'exact', head: true }).gte('created_at', sevenDaysAgo.toISOString()),
        supabaseClient.from('payments').select('amount').gte('created_at', todayStart.toISOString()),
        supabaseClient.from('payments').select('amount').gte('created_at', startOfMonth.toISOString())
      ]);

      const dailyRevenue = todayPayments?.reduce((sum, p) => sum + p.amount, 0) || 0;
      const monthlyRevenue = monthPayments?.reduce((sum, p) => sum + p.amount, 0) || 0;

      return {
        activeStudents: studentCount || 0,
        activeTeachers: teacherCount || 0,
        weeklyAttendance: attendanceCount || 0,
        dailyRevenue,
        monthlyRevenue,
      };
    },
  });

  // Query: Fetch payouts list
  const { data: payouts = [], isLoading: isLoadingPayouts, error: errorPayouts, refetch: refetchPayouts } = useQuery<PayoutItem[]>({
    queryKey: ['teacher_payouts', selectedStatus],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('teacher_payouts')
        .select('*, teacher:users!teacher_payouts_teacher_id_fkey(full_name), student:users!teacher_payouts_student_id_fkey(full_name), class:classes(name)')
        .eq('status', selectedStatus)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as PayoutItem[];
    },
  });

  // Group payouts by Teacher
  const groupedTeachers = useMemo(() => {
    const map: Record<string, GroupedTeacher> = {};
    payouts.forEach((item) => {
      const tId = item.teacher_id;
      const tName = item.teacher?.full_name || 'أستاذ غير معروف';
      if (!map[tId]) {
        map[tId] = {
          teacherId: tId,
          teacherName: tName,
          totalAmount: 0,
          items: [],
        };
      }
      map[tId].totalAmount += item.amount;
      map[tId].items.push(item);
    });
    return Object.values(map).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [payouts]);

  // Mutation: Settle batch payouts
  const settleBatchPayoutsMutation = useMutation({
    mutationFn: async (payoutIds: string[]) => {
      if (!user) throw new Error('لا يوجد جلسة تسجيل دخول نشطة.');
      if (payoutIds.length === 0) return;

      const { error } = await supabaseClient
        .from('teacher_payouts')
        .update({
          status: 'paid',
          paid_at: new Date().toISOString(),
          paid_by: user.id,
        })
        .in('id', payoutIds);

      if (error) throw error;
    },
    onSuccess: () => {
      Alert.alert('نجاح', 'تمت تسوية مستحقات الأستاذ بنجاح.');
      setSelectedTeacherForDetails(null);
      queryClient.invalidateQueries({ queryKey: ['teacher_payouts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_stats'] });
      queryClient.invalidateQueries({ queryKey: ['class_roster'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_payout_summary'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_payouts_ledger'] });
    },
    onError: (err: any) => {
      Alert.alert('خطأ', err.message || 'فشل في تسوية المستحقات.');
    },
  });

  const handleConfirmBatchPayment = () => {
    const selectedIds = Object.keys(checkedItemIds).filter((id) => checkedItemIds[id]);
    if (selectedIds.length === 0) {
      Alert.alert('تنبيه', 'يرجى تحديد دفعة واحدة على الأقل لتسويتها.');
      return;
    }

    Alert.alert(
      'تأكيد الدفع والتسوية',
      `هل أنت متأكد من دفع مبلغ ${checkedTotal} دج لتسوية ${selectedIds.length} دفعة للأستاذ "${selectedTeacherForDetails?.teacherName}"؟`,
      [
        { text: 'إلغاء', style: 'cancel' },
        { text: 'تأكيد ودفع', style: 'default', onPress: () => settleBatchPayoutsMutation.mutate(selectedIds) },
      ]
    );
  };

  const handleRetryAll = () => {
    refetchStats();
    refetchPayouts();
  };

  return (
    <View className="flex-1 bg-slate-950">
      <ScrollView className="flex-1 px-6 pt-6" showsVerticalScrollIndicator={false}>
        {/* Stats Widgets Grid Header */}
        {isLoadingStats ? (
          <View className="flex-row flex-wrap gap-3 mb-6">
            <LoadingSkeleton variant="text" width="48%" height={80} />
            <LoadingSkeleton variant="text" width="48%" height={80} />
          </View>
        ) : errorStats ? (
          <ErrorBanner message="تعذر تحميل إحصائيات لوحة التحكم." onRetry={refetchStats} className="mb-6" />
        ) : stats && (
          <View className="flex-row flex-wrap gap-3 mb-6">
            {/* Active Students Card */}
            <GlassCard intensity="low" className="w-[48%] border border-slate-900 bg-slate-900/30 p-3 h-20 justify-between">
              <View className="flex-row justify-between items-center w-full">
                <Users size={14} color="#3b82f6" />
                <Text className="text-slate-400 font-cairo text-[10px]">الطلاب النشطون</Text>
              </View>
              <Text className="text-white font-inter text-lg font-bold text-right">{stats.activeStudents}</Text>
            </GlassCard>

            {/* Active Teachers Card */}
            <GlassCard intensity="low" className="w-[48%] border border-slate-900 bg-slate-900/30 p-3 h-20 justify-between">
              <View className="flex-row justify-between items-center w-full">
                <Award size={14} color="#10b981" />
                <Text className="text-slate-400 font-cairo text-[10px]">الأساتذة</Text>
              </View>
              <Text className="text-white font-inter text-lg font-bold text-right">{stats.activeTeachers}</Text>
            </GlassCard>

            {/* Daily Cash Card */}
            <GlassCard intensity="low" className="w-[48%] border border-slate-900 bg-slate-900/30 p-3 h-20 justify-between">
              <View className="flex-row justify-between items-center w-full">
                <TrendingUp size={14} color="#8b5cf6" />
                <Text className="text-slate-400 font-cairo text-[10px]">دخل اليوم</Text>
              </View>
              <Text className="text-white font-inter text-sm font-bold text-right" numberOfLines={1}>{stats.dailyRevenue} دج</Text>
            </GlassCard>

            {/* Monthly Cash Card */}
            <GlassCard intensity="low" className="w-[48%] border border-slate-900 bg-slate-900/30 p-3 h-20 justify-between">
              <View className="flex-row justify-between items-center w-full">
                <TrendingUp size={14} color="#ec4899" />
                <Text className="text-slate-400 font-cairo text-[10px]">دخل الشهر الحالي</Text>
              </View>
              <Text className="text-white font-inter text-sm font-bold text-right" numberOfLines={1}>{stats.monthlyRevenue} دج</Text>
            </GlassCard>
          </View>
        )}

        {/* Segmented Control for Payouts Status */}
        <View className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-1.5 mb-6">
          <Pressable
            onPress={() => setSelectedStatus('paid')}
            className={`flex-1 py-2.5 rounded-lg justify-center items-center ${
              selectedStatus === 'paid' ? 'bg-emerald-600' : 'bg-transparent'
            }`}
          >
            <Text
              className={`font-cairoBold text-xs ${
                selectedStatus === 'paid' ? 'text-white' : 'text-slate-400'
              }`}
            >
              السجل المدفوع
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSelectedStatus('pending')}
            className={`flex-1 py-2.5 rounded-lg justify-center items-center ${
              selectedStatus === 'pending' ? 'bg-amber-600' : 'bg-transparent'
            }`}
          >
            <Text
              className={`font-cairoBold text-xs ${
                selectedStatus === 'pending' ? 'text-white' : 'text-slate-400'
              }`}
            >
              مستحقات معلقة
            </Text>
          </Pressable>
        </View>

        {/* Main Grouped Teachers List */}
        {isLoadingPayouts ? (
          <View className="gap-4 pb-12">
            <LoadingSkeleton variant="text" width="100%" height={90} />
            <LoadingSkeleton variant="text" width="100%" height={90} />
          </View>
        ) : errorPayouts ? (
          <ErrorBanner message="تعذر تحميل قائمة مستحقات الأساتذة." onRetry={handleRetryAll} className="my-10" />
        ) : groupedTeachers.length === 0 ? (
          <View className="pb-12">
            <EmptyState
              icon={CheckCircle}
              title={selectedStatus === 'pending' ? 'لا توجد مستحقات معلقة' : 'السجل فارغ'}
              description={
                selectedStatus === 'pending'
                  ? 'تمت تسوية جميع مستحقات الأساتذة المالية في النظام.'
                  : 'لم يتم تسجيل أي دفعات مالية مسواة بعد.'
              }
            />
          </View>
        ) : (
          <View className="pb-24">
            {groupedTeachers.map((teacher) => {
              const isPaidTab = selectedStatus === 'paid';
              return (
                <Pressable
                  key={teacher.teacherId}
                  onPress={() => setSelectedTeacherForDetails(teacher)}
                  style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
                  className="mb-4"
                >
                  <GlassCard
                    intensity="medium"
                    className={`border ${
                      isPaidTab
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-amber-500/30 bg-amber-500/5 shadow-md shadow-amber-500/5'
                    } p-4`}
                  >
                    <View className="flex-row items-center justify-between">
                      {/* Left: View Button */}
                      <View className="flex-row items-center gap-1.5">
                        <ChevronLeft size={16} color={isPaidTab ? '#10b981' : '#f59e0b'} />
                        <Text className={`font-cairoBold text-xs ${isPaidTab ? 'text-emerald-400' : 'text-amber-400'}`}>
                          عرض التفاصيل
                        </Text>
                      </View>

                      {/* Right: Info */}
                      <View className="items-end flex-1 pl-4">
                        <Text className="text-white font-cairoBold text-base text-right">
                          الأستاذ: {teacher.teacherName}
                        </Text>
                        <Text className="text-slate-400 font-cairo text-xs text-right mt-1">
                          {teacher.items.length} طلاب مسجلين
                        </Text>
                        <View className="flex-row items-center gap-1 mt-2">
                          <Text className={`font-interBold text-lg ${isPaidTab ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {teacher.totalAmount} دج
                          </Text>
                        </View>
                      </View>
                    </View>
                  </GlassCard>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Bottom Sheet for Detailed Teacher Payout List */}
      <BottomSheet
        isOpen={selectedTeacherForDetails !== null}
        onClose={() => setSelectedTeacherForDetails(null)}
        title={
          selectedStatus === 'pending'
            ? `مستحقات معلقة: ${selectedTeacherForDetails?.teacherName || ''}`
            : `سجل المستحقات: ${selectedTeacherForDetails?.teacherName || ''}`
        }
      >
        {selectedTeacherForDetails && (
          <View className="w-full">
            {/* Header info */}
            <View className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 mb-4 items-end gap-1.5">
              <Text className="text-slate-400 font-cairo text-xs">إجمالي المستحقات المحددة للدفع:</Text>
              <View className="flex-row items-center gap-1">
                <Text className={`font-interBold text-2xl ${selectedStatus === 'pending' ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {selectedStatus === 'pending' ? checkedTotal : selectedTeacherForDetails.totalAmount} دج
                </Text>
              </View>
              {selectedStatus === 'pending' && (
                <Pressable
                  onPress={handleToggleSelectAll}
                  className="mt-2 flex-row items-center gap-1.5 self-start bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg active:bg-slate-800"
                >
                  <Text className="text-slate-300 font-cairoBold text-xs">
                    {isAllChecked ? 'إلغاء تحديد الكل' : 'تحديد الكل'}
                  </Text>
                </Pressable>
              )}
            </View>

            {/* List of payouts */}
            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false} nestedScrollEnabled>
              {selectedTeacherForDetails.items.map((item) => {
                const isChecked = checkedItemIds[item.id] || false;
                const isPaid = item.status === 'paid';
                return (
                  <Pressable
                    key={item.id}
                    disabled={selectedStatus === 'paid'}
                    onPress={() => handleToggleCheck(item.id)}
                    className="flex-row items-center justify-between bg-slate-950/40 border border-slate-900 rounded-xl p-3.5 mb-2 active:bg-slate-900/60"
                  >
                    {/* Checkbox or Paid status */}
                    {selectedStatus === 'pending' ? (
                      <View className={`w-5 h-5 rounded-md border ${isChecked ? 'bg-amber-600 border-amber-500' : 'bg-slate-900 border-slate-800'} items-center justify-center`}>
                        {isChecked && <Check size={12} color="#ffffff" />}
                      </View>
                    ) : (
                      <View className="flex-row items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-lg">
                        <CheckCircle size={10} color="#10b981" />
                        <Text className="text-emerald-400 font-cairoBold text-[9px]">تم الدفع</Text>
                      </View>
                    )}

                    {/* Details */}
                    <View className="items-end pl-3 flex-1">
                      <Text className="text-white font-cairoBold text-sm text-right">
                        الطالب: {item.student?.full_name || 'غير معروف'}
                      </Text>
                      <Text className="text-slate-400 font-cairo text-xs text-right mt-0.5">
                        الفوج: {item.class?.name || 'غير معروف'}
                      </Text>
                      <View className="flex-row items-center gap-1 mt-1">
                        <Text className="text-slate-500 font-cairo text-[9px]">
                          {isPaid && item.paid_at ? `تاريخ الدفع: ${safeFormatDate(item.paid_at)}` : `تاريخ الاستحقاق: ${safeFormatDate(item.created_at)}`}
                        </Text>
                      </View>
                    </View>

                    {/* Amount */}
                    <View className="flex-row items-center gap-0.5 ml-4">
                      <Text className="text-slate-300 font-interBold text-sm">{item.amount}</Text>
                      <Text className="text-slate-500 font-cairo text-[9px] ml-0.5">دج</Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Action button */}
            {selectedStatus === 'pending' && (
              <Pressable
                onPress={handleConfirmBatchPayment}
                disabled={settleBatchPayoutsMutation.isPending || checkedTotal === 0}
                className="w-full mt-4 py-4 bg-amber-600 active:bg-amber-700 disabled:bg-slate-800 rounded-xl items-center justify-center border border-amber-500"
              >
                {settleBatchPayoutsMutation.isPending ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text className="text-white font-cairoBold text-base">
                    تأكيد دفع {checkedTotal} دج للأستاذ
                  </Text>
                )}
              </Pressable>
            )}
          </View>
        )}
      </BottomSheet>
    </View>
  );
}
