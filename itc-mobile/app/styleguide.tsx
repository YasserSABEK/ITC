import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { PinKeypad } from '../src/components/PinKeypad';
import { BottomSheet } from '../src/components/BottomSheet';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { GlassCard } from '../src/components/GlassCard';
import { StatusBadge } from '../src/components/StatusBadge';
import { SearchBar } from '../src/components/SearchBar';
import { ProgressRing } from '../src/components/ProgressRing';
import { EmptyState } from '../src/components/EmptyState';
import { LoadingSkeleton } from '../src/components/LoadingSkeleton';
import { ErrorBanner } from '../src/components/ErrorBanner';
import { WifiOff, AlertTriangle, Eye, ArrowLeft, Info, HelpCircle } from 'lucide-react-native';

// Simulated rendering bug component
function BuggyComponent() {
  throw new Error('Simulated rendering crash for verification');
  return null;
}

export default function StyleguideScreen() {
  const router = useRouter();
  
  // State variables
  const [pinVal, setPinVal] = useState('');
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const [shouldCrash, setShouldCrash] = useState(false);
  const [mockOffline, setMockOffline] = useState(false);
  const [searchText, setSearchText] = useState('');

  return (
    <ScrollView className="flex-1 bg-slate-950 px-6 py-12">
      {/* Header */}
      <View className="flex-row items-center justify-between mt-6 mb-8">
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
          className="p-2 rounded-lg bg-slate-900 border border-slate-800"
        >
          <ArrowLeft size={18} color="white" />
        </Pressable>
        <Text className="text-xl font-cairoBold text-white">دليل التصميم والأدوات</Text>
      </View>

      {/* Intro info */}
      <Text className="text-slate-400 font-cairo text-sm text-right mb-8 leading-5">
        تحتوي هذه الشاشة على معاينة المكونات الأساسية للتطبيق وإثبات صحة عملها في بيئة التطوير.
      </Text>

      {/* Component 1: Keypad */}
      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-6">
        <Text className="text-lg font-cairoBold text-white text-right mb-4">لوحة المفاتيح والرمز (6 أرقام)</Text>
        <View className="items-center mb-6">
          <Text className="text-2xl font-cairoBold text-blue-400 tracking-wider">
            {pinVal || '------'}
          </Text>
        </View>
        <PinKeypad
          onKeyPress={(num) => {
            if (pinVal.length < 6) setPinVal(pinVal + num);
          }}
          onClear={() => setPinVal('')}
          onDelete={() => setPinVal(pinVal.slice(0, -1))}
        />
      </View>

      {/* Component 2: BottomSheet */}
      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-6">
        <Text className="text-lg font-cairoBold text-white text-right mb-4">نافذة الإجراءات (BottomSheet)</Text>
        <Pressable
          onPress={() => setIsBottomSheetOpen(true)}
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          className="w-full py-3.5 rounded-xl bg-blue-600 justify-center items-center flex-row gap-2"
        >
          <Eye size={18} color="white" />
          <Text className="text-white font-cairoBold text-sm">فتح نافذة الإجراءات</Text>
        </Pressable>
      </View>

      {/* Component 3: Error Boundary Fallback Screen */}
      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-6">
        <Text className="text-lg font-cairoBold text-white text-right mb-2">جدار معالجة الأخطاء (ErrorBoundary)</Text>
        <Text className="text-slate-400 font-cairo text-xs text-right mb-4 leading-5">
          سيؤدي النقر على الزر أدناه إلى إحداث خطأ مقصود في العرض لاختبار شاشة الخطأ العربية.
        </Text>
        
        {shouldCrash ? (
          <ErrorBoundary>
            <BuggyComponent />
          </ErrorBoundary>
        ) : (
          <Pressable
            onPress={() => setShouldCrash(true)}
            style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
            className="w-full py-3.5 rounded-xl bg-amber-600 justify-center items-center flex-row gap-2"
          >
            <AlertTriangle size={18} color="white" />
            <Text className="text-white font-cairoBold text-sm">محاكاة خطأ برمجي</Text>
          </Pressable>
        )}
      </View>

      {/* Component 4: Offline Network Banner */}
      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-6">
        <Text className="text-lg font-cairoBold text-white text-right mb-2">شريط حالة الشبكة (Offline Banner)</Text>
        <Text className="text-slate-400 font-cairo text-xs text-right mb-4 leading-5">
          يمكنك النقر لتفعيل محاكاة انقطاع الإنترنت ومعاينة الشريط المنزلق.
        </Text>
        
        <Pressable
          onPress={() => setMockOffline(!mockOffline)}
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          className={`w-full py-3.5 rounded-xl justify-center items-center flex-row gap-2 border ${
            mockOffline
              ? 'bg-rose-500/20 border-rose-500 text-rose-500'
              : 'bg-slate-800 border-slate-700 text-white'
          }`}
        >
          <WifiOff size={18} color={mockOffline ? '#f43f5e' : '#fff'} />
          <Text className={`font-cairoBold text-sm ${mockOffline ? 'text-rose-400' : 'text-white'}`}>
            {mockOffline ? 'إيقاف محاكاة انقطاع الشبكة' : 'بدء محاكاة انقطاع الشبكة'}
          </Text>
        </Pressable>
      </View>

      {/* Component 5: SearchBar & StatusBadges */}
      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-6">
        <Text className="text-lg font-cairoBold text-white text-right mb-4">شريط البحث والشارات (Search & Badges)</Text>
        
        <SearchBar
          value={searchText}
          onChangeText={setSearchText}
          placeholder="ابحث عن طالب، أستاذ أو صف..."
        />
        
        <View className="flex-row flex-wrap gap-2 mt-4 justify-end">
          <StatusBadge status="success" label="نشط" />
          <StatusBadge status="active" label="قيد الانتظار" />
          <StatusBadge status="warning" label="متأخر" />
          <StatusBadge status="danger" label="ملغي" />
        </View>
      </View>

      {/* Component 6: GlassCard & ProgressRing & Skeleton */}
      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-6">
        <Text className="text-lg font-cairoBold text-white text-right mb-4">البطاقة الزجاجية ومؤشر التقدم والتحميل</Text>
        
        <GlassCard intensity="medium" className="mb-4">
          <View className="flex-row justify-between items-center">
            <ProgressRing progress={75} size={60} />
            <View className="items-end">
              <Text className="text-white font-cairoBold text-base">إجمالي الحضور اليومي</Text>
              <Text className="text-slate-400 font-cairo text-xs mt-1">المعدل العام لنسب حضور الطلاب</Text>
            </View>
          </View>
        </GlassCard>

        <Text className="text-slate-400 font-cairo text-xs text-right mb-2">هيكل التحميل المؤقت (Skeleton):</Text>
        <View className="flex-row gap-3 items-center justify-end mb-2">
          <View className="flex-1 gap-2 items-end">
            <LoadingSkeleton variant="text" width="60%" height={12} />
            <LoadingSkeleton variant="text" width="40%" height={10} />
          </View>
          <LoadingSkeleton variant="circle" width={40} height={40} />
        </View>
      </View>

      {/* Component 7: Inline Error Banner & Empty State */}
      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-12">
        <Text className="text-lg font-cairoBold text-white text-right mb-4">لافتة الخطأ وحالة خلو البيانات</Text>
        
        <ErrorBanner
          message="فشل تحميل البيانات. يرجى التحقق من اتصالك بالإنترنت والمحاولة مجدداً."
          onRetry={() => console.log('Retrying...')}
          className="mb-6"
        />

        <EmptyState
          icon={HelpCircle}
          title="لا توجد نتائج مطابقة"
          description="لم نتمكن من العثور على أي معلومات تطابق الكلمات المفتاحية التي قمت بالبحث عنها."
          actionLabel="إعادة التعيين"
          onAction={() => setSearchText('')}
        />
      </View>

      {/* Render the actual BottomSheet */}
      <BottomSheet
        isOpen={isBottomSheetOpen}
        onClose={() => setIsBottomSheetOpen(false)}
        title="تأكيد العملية الحسابية"
      >
        <View className="py-4 items-center">
          <Text className="text-sm font-cairo text-slate-600 dark:text-slate-400 text-center mb-6 leading-6">
            هل أنت متأكد من رغبتك في حفظ التغييرات وتأكيد دفع الرسوم الدراسية لهذا الطالب؟
          </Text>
          <View className="flex-row gap-3 w-full">
            <Pressable
              onPress={() => setIsBottomSheetOpen(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 justify-center items-center"
            >
              <Text className="text-slate-700 dark:text-slate-300 font-cairoBold text-sm">إلغاء</Text>
            </Pressable>
            <Pressable
              onPress={() => setIsBottomSheetOpen(false)}
              className="flex-1 py-3 rounded-xl bg-blue-600 justify-center items-center"
            >
              <Text className="text-white font-cairoBold text-sm">تأكيد الدفع</Text>
            </Pressable>
          </View>
        </View>
      </BottomSheet>

      {/* Show the mock offline banner if simulated */}
      {mockOffline && (
        <View className="absolute bottom-6 left-4 right-4 bg-rose-600 rounded-xl px-4 py-3 shadow-xl flex-row items-center justify-end border border-rose-500/30 z-50">
          <View className="flex-row items-center gap-3">
            <Text className="text-white font-cairo text-sm text-right">
              لا يوجد اتصال بالإنترنت. يعمل التطبيق في وضع القراءة فقط. (محاكاة)
            </Text>
            <WifiOff size={18} color="white" />
          </View>
        </View>
      )}
    </ScrollView>
  );
}
