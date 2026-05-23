import React, { useState } from 'react';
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
import {
  DollarSign,
  Users,
  Award,
  Calendar,
  CheckCircle,
  Clock,
  TrendingUp,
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

export default function PayoutsScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuthSession();

  // Status Tab selection
  const [selectedStatus, setSelectedStatus] = useState<'pending' | 'paid'>('pending');

  // Query: Fetch dashboard overview stats
  const { data: stats, isLoading: isLoadingStats, error: errorStats, refetch: refetchStats } = useQuery<DashboardStats>({
    queryKey: ['dashboard_stats'],
    queryFn: async () => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const startOfMonth = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      // Parallelize count and sum calls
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

  // Mutation: Settle a payout
  const settlePayoutMutation = useMutation({
    mutationFn: async (payoutId: string) => {
      if (!user) throw new Error('لا يوجد جلسة تسجيل دخول نشطة.');
      
      const { error } = await supabaseClient
        .from('teacher_payouts')
        .update({
          status: 'paid',
          paid_at: new Date().toISOString(),
          paid_by: user.id,
        })
        .eq('id', payoutId);

      if (error) throw error;
    },
    onSuccess: () => {
      Alert.alert('نجاح', 'تمت تسوية المستحقات بنجاح.');
      queryClient.invalidateQueries({ queryKey: ['teacher_payouts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_stats'] });
    },
    onError: (err: any) => {
      Alert.alert('خطأ', err.message || 'فشل في تسوية المستحقات.');
    },
  });

  const handleSettlePayout = (item: PayoutItem) => {
    Alert.alert(
      'تأكيد الدفع والتسوية',
      `هل أنت متأكد من تسوية مستحقات الأستاذ "${item.teacher?.full_name}" بمبلغ ${item.amount} دج؟`,
      [
        { text: 'إلغاء', style: 'cancel' },
        { text: 'تأكيد التسوية', style: 'default', onPress: () => settlePayoutMutation.mutate(item.id) },
      ]
    );
  };

  const renderPayoutItem = ({ item }: { item: PayoutItem }) => {
    const isPaid = item.status === 'paid';
    return (
      <View className="mb-4">
        <GlassCard
          intensity="medium"
          className={`border ${
            isPaid
              ? 'border-amber-500/80 bg-amber-500/5 shadow-md shadow-amber-500/5'
              : 'border-slate-800/80 bg-slate-900/60'
          } p-4`}
        >
          <View className="flex-row items-center justify-between">
            {/* Action / Settlement Info */}
            <View className="items-start gap-2">
              {isPaid ? (
                <View className="flex-row items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-1.5 rounded-lg">
                  <Award size={12} color="#f59e0b" />
                  <Text className="text-amber-400 font-cairoBold text-[10px]">مدفوع</Text>
                </View>
              ) : (
                <Pressable
                  onPress={() => handleSettlePayout(item)}
                  style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.96 : 1 }] }]}
                  className="bg-blue-600 px-4 py-2 rounded-xl justify-center items-center active:opacity-85"
                >
                  <Text className="text-white font-cairoBold text-xs">تسوية</Text>
                </Pressable>
              )}
            </View>

            {/* Main Info */}
            <View className="items-end flex-1 pl-4">
              <Text className="text-white font-cairoBold text-base text-right">
                أستاذ/ة: {item.teacher?.full_name || 'غير محدد'}
              </Text>
              <Text className="text-slate-400 font-cairo text-xs text-right mt-0.5">
                الصف: {item.class?.name || 'غير محدد'}
              </Text>
              <Text className="text-slate-500 font-cairo text-[10px] text-right mt-1.5">
                الطالب: {item.student?.full_name || 'غير محدد'} (اشتراك منتهي)
              </Text>
            </View>
          </View>

          {/* Bottom Details Footer */}
          <View className="flex-row justify-between items-center border-t border-slate-800/40 mt-3 pt-3">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-slate-500 font-cairo text-[10px]">
                {isPaid ? `تاريخ الدفع: ${new Date(item.paid_at!).toLocaleDateString('ar-DZ')}` : 'حالة الدفعة: معلقة'}
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Text className={`${isPaid ? 'text-amber-400 font-cairoBold' : 'text-blue-400 font-cairoBold'} text-sm font-inter`}>
                {item.amount} دج
              </Text>
              <DollarSign size={12} color={isPaid ? '#f59e0b' : '#3b82f6'} />
            </View>
          </View>
        </GlassCard>
      </View>
    );
  };

  const handleRetryAll = () => {
    refetchStats();
    refetchPayouts();
  };

  return (
    <ScrollView className="flex-1 bg-slate-950 px-6 pt-6" showsVerticalScrollIndicator={false}>
      {/* Stats Widgets Grid Header */}
      {isLoadingStats ? (
        <View className="flex-row flex-wrap gap-3 mb-6">
          <LoadingSkeleton variant="text" width="48%" height={80} />
          <LoadingSkeleton variant="text" width="48%" height={80} />
          <LoadingSkeleton variant="text" width="100%" height={80} />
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

          {/* Attendance Card */}
          <GlassCard intensity="low" className="w-[48%] border border-slate-900 bg-slate-900/30 p-3 h-20 justify-between">
            <View className="flex-row justify-between items-center w-full">
              <Calendar size={14} color="#f59e0b" />
              <Text className="text-slate-400 font-cairo text-[10px]">حضور الأسبوع</Text>
            </View>
            <Text className="text-white font-inter text-lg font-bold text-right">{stats.weeklyAttendance}</Text>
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
          <GlassCard intensity="low" className="w-full border border-slate-900 bg-slate-900/30 p-3.5 h-20 justify-between">
            <View className="flex-row justify-between items-center w-full">
              <DollarSign size={14} color="#ec4899" />
              <Text className="text-slate-400 font-cairo text-[10px]">دخل الشهر الحالي</Text>
            </View>
            <Text className="text-white font-inter text-lg font-bold text-right">{stats.monthlyRevenue} دج</Text>
          </GlassCard>
        </View>
      )}

      {/* Segmented Control for Payouts Status */}
      <View className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-1.5 mb-6">
        <Pressable
          onPress={() => setSelectedStatus('paid')}
          className={`flex-1 py-2.5 rounded-lg justify-center items-center ${
            selectedStatus === 'paid' ? 'bg-amber-600' : 'bg-transparent'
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
            selectedStatus === 'pending' ? 'bg-blue-600' : 'bg-transparent'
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

      {/* Main Ledger List */}
      {isLoadingPayouts ? (
        <View className="gap-4 pb-12">
          <LoadingSkeleton variant="text" width="100%" height={90} />
          <LoadingSkeleton variant="text" width="100%" height={90} />
        </View>
      ) : errorPayouts ? (
        <ErrorBanner message="تعذر تحميل قائمة مستحقات الأساتذة." onRetry={handleRetryAll} className="my-10" />
      ) : payouts.length === 0 ? (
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
        <FlatList
          data={payouts}
          keyExtractor={(item) => item.id}
          renderItem={renderPayoutItem}
          scrollEnabled={false} // Disable inside parent ScrollView
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}
    </ScrollView>
  );
}
