import React, { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  View,
  Text,
  Pressable,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { useAuthSession } from '../../src/hooks/useAuthSession';
import { useLogout } from '../../src/hooks/useLogout';
import { GlassCard } from '../../src/components/GlassCard';
import { StatusBadge } from '../../src/components/StatusBadge';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { User, LogOut, DollarSign, Calendar, BookOpen, UserCheck } from 'lucide-react-native';

interface PayoutItem {
  id: string;
  amount: number;
  status: 'pending' | 'paid';
  created_at: string;
  paid_at: string | null;
  class?: {
    name: string;
    subject?: { name: string } | null;
  } | null;
  student?: {
    full_name: string;
  } | null;
}

export default function ProfileScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const { logout } = useLogout();
  const teacherId = user?.id;

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch Payout Summary (RPC)
  const {
    data: summary = { total_pending: 0, total_paid: 0 },
    isLoading: isLoadingSummary,
    error: errorSummary,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ['teacher_payout_summary', teacherId],
    enabled: !!teacherId,
    queryFn: async () => {
      const { data, error } = await supabaseClient.rpc('get_teacher_payout_summary', {
        p_teacher_id: teacherId,
      });
      if (error) throw error;
      
      // If data is array (RETURNS TABLE), extract first row
      const row = Array.isArray(data) ? data[0] : data;
      return {
        total_pending: Number(row?.total_pending || 0),
        total_paid: Number(row?.total_paid || 0),
      };
    },
  });

  // Fetch Payouts Ledger
  const {
    data: payouts = [],
    isLoading: isLoadingPayouts,
    error: errorPayouts,
    refetch: refetchPayouts,
  } = useQuery<PayoutItem[]>({
    queryKey: ['teacher_payouts_ledger', teacherId],
    enabled: !!teacherId,
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('teacher_payouts')
        .select('*, class:classes(name, subject:subjects(name)), student:users!teacher_payouts_student_id_fkey(full_name)')
        .eq('teacher_id', teacherId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as PayoutItem[];
    },
  });

  useFocusEffect(
    useCallback(() => {
      if (teacherId) {
        refetchSummary();
        refetchPayouts();
      }
    }, [teacherId, refetchSummary, refetchPayouts])
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refetchSummary(), refetchPayouts()]);
    } catch (e) {
      console.error(e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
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

  const renderPayoutItem = ({ item }: { item: PayoutItem }) => (
    <GlassCard intensity="medium" className="mb-3 border border-slate-800/80">
      <View className="flex-row items-center justify-between">
        {/* Status Badge & Amount */}
        <View className="items-start">
          <Text className={`font-cairoBold text-base ${item.status === 'paid' ? 'text-emerald-400' : 'text-orange-400'}`}>
            {item.amount.toLocaleString()} دج
          </Text>
          <View className="mt-1">
            <StatusBadge
              status={item.status === 'paid' ? 'success' : 'warning'}
              label={item.status === 'paid' ? 'مدفوعة' : 'معلقة'}
            />
          </View>
        </View>

        {/* Details */}
        <View className="items-end flex-1 pl-4">
          <Text className="text-white font-cairoBold text-sm text-right">
            {item.student?.full_name || 'طالب غير معروف'}
          </Text>
          <Text className="text-slate-400 font-cairo text-xs text-right mt-0.5">
            {item.class?.name || 'فوج غير معروف'} • {item.class?.subject?.name || ''}
          </Text>
          <View className="flex-row items-center gap-1.5 justify-end mt-1.5">
            <Text className="text-slate-500 font-cairo text-[10px]">
              {formatDate(item.created_at)}
            </Text>
            <Calendar size={10} color="#64748b" />
          </View>
        </View>
      </View>
    </GlassCard>
  );

  return (
    <View className="flex-1 bg-slate-950 px-6 pt-6">
      {/* Offline Alert Banner */}
      <OfflineBanner />

      {/* Profile Info Header */}
      <View className="flex-row justify-between items-center mb-6">
        <Pressable
          onPress={logout}
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.96 : 1 }] }]}
          className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 flex-row gap-2 items-center active:opacity-75"
        >
          <Text className="text-red-400 font-cairoBold text-xs">خروج</Text>
          <LogOut size={16} color="#f87171" />
        </Pressable>

        <View className="flex-row items-center gap-3">
          <View className="items-end">
            <Text className="text-white font-cairoBold text-lg">{user?.user_metadata?.full_name || 'الأستاذ'}</Text>
            <Text className="text-slate-500 font-cairo text-xs">{user?.phone || ''}</Text>
          </View>
          <View className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 justify-center items-center">
            <User size={24} color="#ea580c" />
          </View>
        </View>
      </View>

      {/* Summary Payout Cards */}
      <View className="flex-row gap-4 mb-6">
        {/* Paid Card */}
        <GlassCard intensity="high" className="flex-1 border-emerald-950 py-4 items-center">
          <View className="w-8 h-8 rounded-full bg-emerald-500/10 justify-center items-center mb-2">
            <DollarSign size={16} color="#10b981" />
          </View>
          <Text className="text-slate-400 font-cairo text-xs">مستحقات مستلمة</Text>
          {isLoadingSummary ? (
            <ActivityIndicator size="small" color="#10b981" className="mt-1" />
          ) : (
            <Text className="text-emerald-400 font-cairoBold text-lg mt-1 text-center">
              {summary.total_paid.toLocaleString()} دج
            </Text>
          )}
        </GlassCard>

        {/* Owed Card */}
        <GlassCard intensity="high" className="flex-1 border-orange-950 py-4 items-center">
          <View className="w-8 h-8 rounded-full bg-orange-500/10 justify-center items-center mb-2">
            <DollarSign size={16} color="#f97316" />
          </View>
          <Text className="text-slate-400 font-cairo text-xs">مستحقات معلقة</Text>
          {isLoadingSummary ? (
            <ActivityIndicator size="small" color="#f97316" className="mt-1" />
          ) : (
            <Text className="text-orange-400 font-cairoBold text-lg mt-1 text-center">
              {summary.total_pending.toLocaleString()} دج
            </Text>
          )}
        </GlassCard>
      </View>

      {/* Ledger Section Title */}
      <View className="flex-row justify-end items-center mb-4">
        <Text className="text-slate-300 font-cairoBold text-base mr-2">سجل الحصص والمستحقات</Text>
        <BookOpen size={16} color="#94a3b8" />
      </View>

      {/* Ledger List */}
      {isLoadingPayouts ? (
        <View className="flex-1 gap-4">
          <LoadingSkeleton variant="text" width="100%" height={70} />
          <LoadingSkeleton variant="text" width="100%" height={70} />
        </View>
      ) : errorPayouts ? (
        <ErrorBanner message="فشل تحميل سجل المستحقات المالية." onRetry={refetchPayouts} className="my-auto" />
      ) : payouts.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <DollarSign size={48} color="#64748b" className="mb-4" />
          <Text className="text-slate-400 font-cairoBold text-lg text-center">لا توجد مستحقات مالية بعد</Text>
          <Text className="text-slate-500 font-cairo text-sm text-center mt-1">
            سيتم إدراج المستحقات هنا بمجرد تسجيل حضور الطلاب في الأفواج.
          </Text>
        </View>
      ) : (
        <FlatList
          data={payouts}
          keyExtractor={(item) => item.id}
          renderItem={renderPayoutItem}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor="#ea580c" />
          }
        />
      )}
    </View>
  );
}
