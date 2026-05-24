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
import { ProgressRing } from '../../src/components/ProgressRing';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import { EmptyState } from '../../src/components/EmptyState';
import { GraduationCap, Receipt, AlertTriangle, Calendar, User, BookOpen } from 'lucide-react-native';

interface SubscriptionItem {
  id: string;
  sessions_remaining: number;
  status: string;
  created_at: string;
  class?: {
    id: string;
    name: string;
    price_per_8_sessions: number;
    subject?: { name: string } | null;
    teacher?: { full_name: string } | null;
  } | null;
}

interface PaymentItem {
  id: string;
  receipt_number: number;
  amount: number;
  created_at: string;
  class?: {
    name: string;
    subject?: { name: string } | null;
  } | null;
}

export default function StudentSubscriptionsScreen() {
  const { user } = useAuthSession();
  const userId = user?.id;
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch active subscriptions
  const {
    data: subscriptions = [],
    isLoading: isLoadingSubs,
    error: errorSubs,
    refetch: refetchSubs,
  } = useQuery<SubscriptionItem[]>({
    queryKey: ['student_subscriptions', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('student_subscriptions')
        .select(`
          id,
          sessions_remaining,
          status,
          created_at,
          class:classes (
            id,
            name,
            price_per_8_sessions,
            subject:subjects ( name ),
            teacher:users!classes_teacher_id_fkey ( full_name )
          )
        `)
        .eq('student_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as unknown as SubscriptionItem[];
    },
  });

  // Fetch payments ledger (limited to 50 items)
  const {
    data: payments = [],
    isLoading: isLoadingPayments,
    error: errorPayments,
    refetch: refetchPayments,
  } = useQuery<PaymentItem[]>({
    queryKey: ['student_payments', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('payments')
        .select(`
          id,
          receipt_number,
          amount,
          created_at,
          class:classes (
            name,
            subject:subjects ( name )
          )
        `)
        .eq('student_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as unknown as PaymentItem[];
    },
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refetchSubs(), refetchPayments()]);
    } catch (e) {
      console.error('Error refreshing subscriptions & payments:', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    // Shift UTC time by +1 hour to align with Africa/Algiers timezone (which is always UTC+1)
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

  const formatCurrency = (amount: number) => {
    if (amount === undefined || amount === null || isNaN(amount)) return '0 دج';
    return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} دج`;
  };

  // Modular Subscription Card
  const SubscriptionCard = ({ sub }: { sub: SubscriptionItem }) => {
    const sessionsUsed = Math.max(0, 8 - sub.sessions_remaining);
    const progressPercent = Math.min(Math.max((sessionsUsed / 8) * 100, 0), 100);
    const isLowCredits = sub.sessions_remaining <= 1;

    return (
      <GlassCard intensity="medium" className="mb-4 border-slate-800/80">
        <View className="flex-row-reverse items-center justify-between">
          {/* Right side: Info */}
          <View className="items-end flex-1 pl-4">
            <Text className="text-white font-cairoBold text-base text-right">
              {sub.class?.name || 'فوج دراسي'}
            </Text>
            <Text className="text-blue-400 font-cairo text-xs text-right mt-0.5">
              {sub.class?.subject?.name || 'مادة دراسية'}
            </Text>

            {/* Teacher */}
            <View className="flex-row items-center gap-1.5 justify-end mt-2">
              <Text className="text-slate-400 font-cairo text-xs">
                {sub.class?.teacher?.full_name || 'أستاذ غير معروف'}
              </Text>
              <User size={12} className="text-slate-500" />
            </View>

            {/* Completed sessions vs total */}
            <View className="items-end mt-3">
              <Text className="text-slate-300 font-cairo text-xs text-right">
                الحصص المستهلكة: <Text className="font-sans font-semibold text-white">{sessionsUsed}</Text> من <Text className="font-sans font-semibold text-white">8</Text>
              </Text>
              <Text className="text-slate-400 font-cairo text-xs text-right mt-1">
                الحصص المتبقية: <Text className={`font-sans font-semibold ${isLowCredits ? 'text-rose-400' : 'text-blue-400'}`}>{sub.sessions_remaining}</Text> حصة
              </Text>
            </View>
          </View>

          {/* Left side: Progress Ring */}
          <View className="items-center justify-center pr-2">
            <ProgressRing
              progress={progressPercent}
              size={72}
              strokeWidth={7}
              color={isLowCredits ? '#f43f5e' : '#2563eb'}
              backgroundColor="#1e293b"
            />
          </View>
        </View>

        {/* Low Credits Warning Banner */}
        {isLowCredits && (
          <View className="mt-4 bg-rose-500/10 border border-rose-500/25 rounded-xl p-3 flex-row gap-2.5 items-start justify-end w-full">
            <Text className="text-rose-300 font-cairo text-xs text-right leading-5 flex-1">
              تنبيه: حصصك المتبقية في فوج {sub.class?.name || ''} هي {sub.sessions_remaining === 0 ? '0 (منتهية)' : sub.sessions_remaining}. يرجى التقرب من مكتب الاستقبال لتسديد الاشتراك ومواصلة الدراسة.
            </Text>
            <AlertTriangle size={14} className="text-rose-400 mt-0.5" />
          </View>
        )}
      </GlassCard>
    );
  };

  const isDataEmpty = subscriptions.length === 0 && payments.length === 0;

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
        {isLoadingSubs || isLoadingPayments ? (
          <View className="gap-6 mt-4">
            <View className="gap-2">
              <LoadingSkeleton variant="text" width={120} height={22} />
              <LoadingSkeleton variant="rect" width="100%" height={120} />
            </View>
            <View className="gap-2">
              <LoadingSkeleton variant="text" width={140} height={22} />
              <LoadingSkeleton variant="rect" width="100%" height={70} />
              <LoadingSkeleton variant="rect" width="100%" height={70} />
            </View>
          </View>
        ) : errorSubs || errorPayments ? (
          <ErrorBanner
            message="فشل تحميل البيانات المالية. يرجى التحقق من اتصال الشبكة والتحاول مجدداً."
            onRetry={handleRefresh}
            className="mt-6"
          />
        ) : isDataEmpty ? (
          <View className="mt-20">
            <EmptyState
              icon={GraduationCap}
              title="لا توجد بيانات دراسية"
              description="أنت غير مسجل في أي فوج نشط ولا يوجد سجل مدفوعات باسمك حالياً."
            />
          </View>
        ) : (
          <View className="pb-16 mt-2">
            {/* Active Subscriptions Section */}
            <View className="mb-8">
              <View className="flex-row items-center gap-2 mb-4 justify-end">
                <Text className="text-slate-200 font-cairoBold text-base">
                  اشتراكاتي النشطة
                </Text>
                <GraduationCap size={18} className="text-blue-500" />
              </View>

              {subscriptions.length === 0 ? (
                <GlassCard intensity="low" className="border-slate-900 py-6 items-center">
                  <Text className="text-slate-400 font-cairo text-sm text-center">
                    لا توجد اشتراكات نشطة حالياً.
                  </Text>
                </GlassCard>
              ) : (
                subscriptions.map((sub) => <SubscriptionCard key={sub.id} sub={sub} />)
              )}
            </View>

            {/* Payments Ledger Section */}
            <View>
              <View className="flex-row items-center gap-2 mb-4 justify-end">
                <Text className="text-slate-200 font-cairoBold text-base">
                  سجل الدفع والتسديد
                </Text>
                <Receipt size={18} className="text-blue-500" />
              </View>

              {payments.length === 0 ? (
                <GlassCard intensity="low" className="border-slate-900 py-6 items-center">
                  <Text className="text-slate-400 font-cairo text-sm text-center">
                    لا توجد مدفوعات مسجلة بعد.
                  </Text>
                </GlassCard>
              ) : (
                payments.map((payment) => (
                  <GlassCard
                    key={payment.id}
                    intensity="medium"
                    className="mb-3 border-slate-800/80"
                  >
                    <View className="flex-row-reverse items-center justify-between">
                      {/* Right side: Class & Subject */}
                      <View className="items-end flex-1 pl-4">
                        <Text className="text-white font-cairoBold text-sm text-right">
                          {payment.class?.name || 'فوج دراسي'}
                        </Text>
                        <Text className="text-slate-400 font-cairo text-xs text-right mt-0.5">
                          {payment.class?.subject?.name || 'مادة دراسية'}
                        </Text>
                        
                        {/* Receipt Date */}
                        <View className="flex-row items-center gap-1.5 justify-end mt-2">
                          <Text className="text-slate-500 font-sans text-[10px] font-semibold">
                            {formatDate(payment.created_at)}
                          </Text>
                          <Calendar size={11} className="text-slate-500" />
                        </View>
                      </View>

                      {/* Left side: Amount & Receipt # */}
                      <View className="items-start border-r border-slate-800/80 pr-4 flex-none min-w-[120px]">
                        <Text className="text-emerald-400 font-sans text-base font-bold">
                          {formatCurrency(payment.amount)}
                        </Text>
                        
                        <View className="mt-1 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md">
                          <Text className="text-slate-400 font-sans text-[10px] font-bold">
                            وصل #{String(payment.receipt_number).padStart(3, '0')}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </GlassCard>
                ))
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

