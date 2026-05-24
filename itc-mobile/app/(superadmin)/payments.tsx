import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  TextInput,
  Alert,
  ActivityIndicator,
  Keyboard,
  TouchableWithoutFeedback,
  ScrollView,
  Platform,
  Linking,
  Share,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { useAuthSession } from '../../src/hooks/useAuthSession';
import { useNavigation, useFocusEffect } from 'expo-router';
import { GlassCard } from '../../src/components/GlassCard';
import { BottomSheet } from '../../src/components/BottomSheet';
import { EmptyState } from '../../src/components/EmptyState';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import {
  CreditCard,
  Plus,
  Share2,
  Users,
  Search,
  BookOpen,
  DollarSign,
  ChevronRight,
  User,
  Clock,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Calendar,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Lock,
  Unlock,
  AlertTriangle,
  FileSpreadsheet,
} from 'lucide-react-native';

interface StudentItem {
  id: string;
  full_name: string;
  phone: string;
}

interface ClassItem {
  id: string;
  name: string;
  price_per_8_sessions: number;
  subject?: { name: string } | null;
  teacher?: { full_name: string } | null;
  teacher_id?: string;
}

interface PaymentItem {
  id: string;
  receipt_number: number;
  amount: number;
  created_at: string;
  student?: { full_name: string } | null;
  class?: {
    name: string;
    subject?: { name: string } | null;
  } | null;
  cashier?: { full_name: string } | null;
}

// Module-level store for auto-select params (set by subscriptions screen before navigation)
export const pendingAutoSelect: { studentId?: string; classId?: string } = {};

export default function PaymentsScreen() {
  const queryClient = useQueryClient();
  const { user, userRole } = useAuthSession();
  const navigation = useNavigation();

  // Read & clear any pending auto-select params (set by subscriptions page)
  const [autoSelectStudentId] = useState(() => {
    const val = pendingAutoSelect.studentId;
    delete pendingAutoSelect.studentId;
    return val;
  });
  const [autoSelectClassId] = useState(() => {
    const val = pendingAutoSelect.classId;
    delete pendingAutoSelect.classId;
    return val;
  });

  // Selected Date state (Day-by-day navigation)
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  // Collapsible summary card state
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false);

  // Bottom sheets states
  const [isRecordSheetOpen, setIsRecordSheetOpen] = useState(false);
  const [isExpenseSheetOpen, setIsExpenseSheetOpen] = useState(false);
  const [isClosingSheetOpen, setIsClosingSheetOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // Form states: Income
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Drilldown states inside sheet: Income
  const [paymentSelectionMode, setPaymentSelectionMode] = useState<'hierarchy' | 'flat'>('hierarchy');
  const [drillTeacherId, setDrillTeacherId] = useState('');
  const [drillClassId, setDrillClassId] = useState('');

  // Form states: Expense
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [expenseSubmitting, setExpenseSubmitting] = useState(false);

  // Form states: Cash Drawer Closing
  const [actualCash, setActualCash] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [closingError, setClosingError] = useState<string | null>(null);
  const [closingSubmitting, setClosingSubmitting] = useState(false);

  // Form states: Date Picker
  const [customDay, setCustomDay] = useState(new Date().getDate().toString());
  const [customMonth, setCustomMonth] = useState((new Date().getMonth() + 1).toString());
  const [customYear, setCustomYear] = useState(new Date().getFullYear().toString());

  // Time boundaries for selected date in Algerian Timezone (UTC+1)
  const getAlgerianDayRange = (d: Date) => {
    // Shift UTC time by +1 hour to align with Africa/Algiers timezone (which is always UTC+1)
    const algeriaTime = new Date(d.getTime() + 1 * 60 * 60 * 1000);
    const year = algeriaTime.getUTCFullYear();
    const monthVal = algeriaTime.getUTCMonth(); // 0-11
    const dayVal = algeriaTime.getUTCDate(); // 1-31
    const dayOfWeekVal = algeriaTime.getUTCDay(); // 0-6
    
    const monthStr = String(monthVal + 1).padStart(2, '0');
    const dayStr = String(dayVal).padStart(2, '0');
    const dateStr = `${year}-${monthStr}-${dayStr}`;
    
    return {
      start: `${dateStr}T00:00:00+01:00`,
      end: `${dateStr}T23:59:59+01:00`,
      dateStr,
      dayNum: dayVal,
      monthNum: monthVal,
      dayOfWeekIndex: dayOfWeekVal,
    };
  };

  // Get ISO-8601 string for selected date with the exact current time in Algerian timezone (UTC+1)
  const getAlgerianDateTimeStr = (d: Date) => {
    const { dateStr } = getAlgerianDayRange(d);
    
    // Shift current device time to Algeria timezone (UTC+1)
    const now = new Date();
    const algeriaNow = new Date(now.getTime() + 1 * 60 * 60 * 1000);
    const hours = String(algeriaNow.getUTCHours()).padStart(2, '0');
    const minutes = String(algeriaNow.getUTCMinutes()).padStart(2, '0');
    const seconds = String(algeriaNow.getUTCSeconds()).padStart(2, '0');
    
    return `${dateStr}T${hours}:${minutes}:${seconds}+01:00`;
  };

  const formatCurrency = (num: number) => {
    if (num === undefined || num === null || isNaN(num)) return '0';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const { start, end, dateStr } = getAlgerianDayRange(selectedDate);

  // 1. Fetch all students
  const { data: students = [], refetch: refetchStudents } = useQuery<StudentItem[]>({
    queryKey: ['all_students'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('users')
        .select('id, full_name, phone')
        .eq('role', 'student')
        .order('full_name', { ascending: true });
      if (error) throw error;
      return data as StudentItem[];
    },
  });

  // 2. Fetch all active classes
  const { data: classes = [], refetch: refetchClasses } = useQuery<ClassItem[]>({
    queryKey: ['active_classes_payments'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('classes')
        .select('*, teacher:users!classes_teacher_id_fkey(full_name), subject:subjects(name)')
        .eq('is_active', true)
        .order('name', { ascending: true });
      if (error) throw error;
      return data as any[];
    },
  });

  // 3. Fetch all enrollments
  const { data: allEnrollments = [], refetch: refetchEnrollments } = useQuery<any[]>({
    queryKey: ['all_enrollments_payments'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('student_classes')
        .select('*, student:users!student_classes_student_id_fkey(*)');
      if (error) throw error;
      return data;
    },
  });

  // 4. Fetch income payments for selected date
  const {
    data: dailyPayments = [],
    isLoading: isLoadingPayments,
    error: errorPayments,
    refetch: refetchDailyPayments,
  } = useQuery<PaymentItem[]>({
    queryKey: ['daily_payments', start, end],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('payments')
        .select('*, student:users!payments_student_id_fkey(full_name), class:classes(name, subject:subjects(name)), cashier:users!payments_processed_by_fkey(full_name)')
        .gte('created_at', start)
        .lte('created_at', end)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as any[];
    },
  });

  // 5. Fetch expenses for selected date
  const {
    data: dailyExpenses = [],
    isLoading: isLoadingExpenses,
    error: errorExpenses,
    refetch: refetchDailyExpenses,
  } = useQuery<any[]>({
    queryKey: ['daily_expenses', start, end],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('expenses')
        .select('*, cashier:users!expenses_processed_by_fkey(full_name)')
        .gte('created_at', start)
        .lte('created_at', end)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  // 6. Fetch cash closing for selected date
  const {
    data: closing = null,
    isLoading: isLoadingClosing,
    refetch: refetchClosing,
  } = useQuery<any | null>({
    queryKey: ['cash_closing', dateStr],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('cash_closings')
        .select('*, closed_user:users!cash_closings_closed_by_fkey(full_name)')
        .eq('closed_date', dateStr)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
  });

  useFocusEffect(
    React.useCallback(() => {
      refetchStudents();
      refetchClasses();
      refetchEnrollments();
      refetchDailyPayments();
      refetchDailyExpenses();
      refetchClosing();
    }, [
      refetchStudents,
      refetchClasses,
      refetchEnrollments,
      refetchDailyPayments,
      refetchDailyExpenses,
      refetchClosing,
    ])
  );

  const isClosed = !!closing;

  // Extract unique active teachers
  const activeTeachers = classes.reduce((acc: any[], cls: any) => {
    if (cls.teacher && !acc.some((t) => t.id === cls.teacher_id)) {
      acc.push({ id: cls.teacher_id, full_name: cls.teacher.full_name });
    }
    return acc;
  }, []);

  // Fetch classes the selected student is enrolled in (for flat mode selector fallback)
  const { data: studentClasses = [], isLoading: isLoadingStudentClasses } = useQuery<ClassItem[]>({
    queryKey: ['student_enrolled_classes', selectedStudent?.id],
    enabled: !!selectedStudent?.id,
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('student_classes')
        .select('class:classes(id, name, price_per_8_sessions, subject:subjects(name))')
        .eq('student_id', selectedStudent?.id);

      if (error) throw error;
      return (data || []).map((d: any) => d.class) as ClassItem[];
    },
  });

  // Handle auto-selection when navigating with parameters from renewals list
  useEffect(() => {
    if (autoSelectStudentId && students.length > 0) {
      const student = students.find((s) => s.id === autoSelectStudentId);
      if (student) {
        handleSelectStudent(student);
        if (autoSelectClassId) {
          setTimeout(() => {
            handleSelectClass(autoSelectClassId);
            setIsRecordSheetOpen(true);
          }, 300);
        } else {
          setIsRecordSheetOpen(true);
        }
      }
    }
  }, [autoSelectStudentId, autoSelectClassId, students]);

  // Compute daily aggregates
  const dailyIncome = dailyPayments.reduce((sum, item) => sum + (item.amount || 0), 0);
  const dailySpending = dailyExpenses.reduce((sum, item) => sum + (item.amount || 0), 0);
  const netCash = dailyIncome - dailySpending;
  
  const parsedActualCash = parseInt(actualCash);
  const difference = !isNaN(parsedActualCash) ? parsedActualCash - netCash : 0;

  // Combine payments & expenses chronologically
  const combinedTransactions = [
    ...dailyPayments.map((p) => ({
      ...p,
      type: 'income' as const,
      timestamp: new Date(p.created_at ? p.created_at.replace(' ', 'T') : Date.now()),
    })),
    ...dailyExpenses.map((e) => ({
      ...e,
      type: 'expense' as const,
      timestamp: new Date(e.created_at ? e.created_at.replace(' ', 'T') : Date.now()),
    })),
  ].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  // Filter students locally for instant type-to-search dropdown
  const filteredStudentsDropdown = studentSearchQuery.trim()
    ? students.filter(
        (s) =>
          s.full_name.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
          s.phone.includes(studentSearchQuery)
      )
    : [];

  const handleOpenRecordSheet = () => {
    if (isClosed) {
      Alert.alert('تنبيه', 'لا يمكن تسجيل المقبوضات لأن الصندوق مقفل لهذا اليوم.');
      return;
    }
    setSelectedStudent(null);
    setStudentSearchQuery('');
    setSelectedClassId('');
    setPaymentAmount('');
    setSubmitError(null);
    setDrillTeacherId('');
    setDrillClassId('');
    setIsRecordSheetOpen(true);
  };

  const handleOpenExpenseSheet = () => {
    if (isClosed) {
      Alert.alert('تنبيه', 'لا يمكن تسجيل النفقات لأن الصندوق مقفل لهذا اليوم.');
      return;
    }
    setExpenseTitle('');
    setExpenseAmount('');
    setExpenseError(null);
    setIsExpenseSheetOpen(true);
  };

  const handleOpenClosingSheet = () => {
    if (isClosed) {
      Alert.alert('تنبيه', 'لقد تم إقفال صندوق هذا اليوم بالفعل.');
      return;
    }
    setActualCash(netCash.toString());
    setClosingNotes('');
    setClosingError(null);
    setIsClosingSheetOpen(true);
  };

  // Set header options dynamically
  useEffect(() => {
    navigation.setOptions({
      headerLeft: () => {
        if (isClosed) {
          return (
            <View style={{ marginLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(245, 158, 11, 0.1)', borderColor: 'rgba(245, 158, 11, 0.2)', borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99 }}>
              <Lock size={11} color="#f59e0b" />
              <Text style={{ color: '#f59e0b', fontFamily: 'Cairo_700Bold', fontSize: 10 }}>مقفل 🔒</Text>
            </View>
          );
        } else {
          return (
            <Pressable
              onPress={handleOpenClosingSheet}
              style={{ marginLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#d97706', borderColor: '#b45309', borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99 }}
            >
              <Unlock size={11} color="#ffffff" />
              <Text style={{ color: '#ffffff', fontFamily: 'Cairo_700Bold', fontSize: 10 }}>إقفال 🔓</Text>
            </Pressable>
          );
        }
      }
    });
  }, [navigation, isClosed, netCash]);

  const handleSelectStudent = (student: StudentItem) => {
    setSelectedStudent(student);
    setStudentSearchQuery(student.full_name);
    setSelectedClassId('');
    setPaymentAmount('');
    setSubmitError(null);
  };

  const handleSelectClass = (classId: string) => {
    setSelectedClassId(classId);
    setSubmitError(null);
    const chosenClass = classes.find((c) => c.id === classId);
    if (chosenClass) {
      setPaymentAmount(chosenClass.price_per_8_sessions.toString());
    }
  };

  // Day-by-day navigation helpers
  const handlePrevDay = () => {
    const prev = new Date(selectedDate.getTime() - 24 * 60 * 60 * 1000);
    setSelectedDate(prev);
  };

  const handleNextDay = () => {
    const next = new Date(selectedDate.getTime() + 24 * 60 * 60 * 1000);
    // Limit navigation to today
    if (next.getTime() > Date.now()) return;
    setSelectedDate(next);
  };

  const isSelectedToday = () => {
    const todayStr = getAlgerianDayRange(new Date()).dateStr;
    return dateStr === todayStr;
  };

  const formatSelectedDateArabic = () => {
    const daysArabic = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const monthsArabic = [
      'جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان',
      'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];
    const { dayNum, monthNum, dayOfWeekIndex } = getAlgerianDayRange(selectedDate);
    const dayName = daysArabic[dayOfWeekIndex];
    const monthName = monthsArabic[monthNum];
    
    if (isSelectedToday()) {
      return `اليوم (${dayName} ${dayNum} ${monthName})`;
    }
    // Check if yesterday
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const yesterdayStr = getAlgerianDayRange(yesterday).dateStr;
    if (dateStr === yesterdayStr) {
      return `أمس (${dayName} ${dayNum} ${monthName})`;
    }

    return `${dayName}، ${dayNum} ${monthName}`;
  };

  // Generate last 7 days for quick select horizontal header
  const getQuickDays = () => {
    const list = [];
    const daysArabic = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const monthsArabic = [
      'جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان',
      'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const bounds = getAlgerianDayRange(d);
      const dayOfWeek = daysArabic[bounds.dayOfWeekIndex];
      const monthName = monthsArabic[bounds.monthNum];
      
      list.push({
        date: d,
        label: `${dayOfWeek}، ${bounds.dayNum} ${monthName}`,
        shortLabel: `${bounds.dayNum} ${monthName}`,
        dayOfWeek,
        dayNum: bounds.dayNum,
        dateStr: bounds.dateStr,
      });
    }
    return list;
  };

  const handleShareReceipt = async (payment: PaymentItem) => {
    const studentName = payment.student?.full_name || '';
    const className = payment.class?.name || '';
    const subjectName = payment.class?.subject?.name || '';
    const amount = payment.amount;
    const receiptNum = payment.receipt_number;
    const receiptDate = new Date(payment.created_at ? payment.created_at.replace(' ', 'T') : Date.now());
    const algeriaReceiptTime = new Date(receiptDate.getTime() + 1 * 60 * 60 * 1000);
    const dateStrFormatted = `${algeriaReceiptTime.getUTCFullYear()}-${String(algeriaReceiptTime.getUTCMonth() + 1).padStart(2, '0')}-${String(algeriaReceiptTime.getUTCDate()).padStart(2, '0')}`;

    const message = `سند قبض رقم: ${receiptNum}\nالطالب: ${studentName}\nالمادة/الفوج: ${subjectName} (${className})\nالمبلغ: ${amount} دج\nالتاريخ: ${dateStrFormatted}\nشكراً لكم على ثقتكم!`;
    const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(message)}`;

    try {
      const supported = await Linking.canOpenURL(whatsappUrl);
      if (supported) {
        await Linking.openURL(whatsappUrl);
      } else {
        await Share.share({
          message: message,
          title: `سند قبض رقم ${receiptNum}`,
        });
      }
    } catch (err) {
      console.error('Error sharing receipt:', err);
    }
  };

  // Submit Income Payment
  const handleSubmitPayment = async () => {
    setSubmitError(null);

    if (!selectedStudent) {
      setSubmitError('الرجاء اختيار الطالب أولاً.');
      return;
    }

    if (!selectedClassId) {
      setSubmitError('الرجاء اختيار الفوج/المادة.');
      return;
    }

    const parsedAmount = parseInt(paymentAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > 50000) {
      setSubmitError('الرجاء إدخال مبلغ صحيح بين 0 و 50,000 دج.');
      return;
    }

    const targetClass = classes.find((c) => c.id === selectedClassId);
    const targetClassName = targetClass?.subject?.name
      ? `${targetClass.subject.name} (${targetClass.name})`
      : targetClass?.name || '';

    Alert.alert(
      'تأكيد الدفع النقدي',
      `هل أنت متأكد من تسجيل مبلغ ${parsedAmount} دج للطالب ${selectedStudent.full_name} في فوج ${targetClassName}؟`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'تأكيد وتسجيل',
          onPress: async () => {
            setIsSubmitting(true);
            try {
              // Call database RPC
              const { data: subscriptionId, error: rpcError } = await supabaseClient.rpc(
                'record_cash_payment',
                {
                  p_student_id: selectedStudent.id,
                  p_class_id: selectedClassId,
                  p_amount: parsedAmount,
                  p_processed_by: user?.id || null,
                }
              );

              if (rpcError) throw rpcError;

              // Force mutate payment date to match selected Date if recording on past day
              if (!isSelectedToday()) {
                await supabaseClient
                  .from('payments')
                  .update({ created_at: getAlgerianDateTimeStr(selectedDate) })
                  .eq('subscription_id', subscriptionId);
              }

              // Invalidate caches
              queryClient.invalidateQueries({ queryKey: ['daily_payments'] });
              queryClient.invalidateQueries({ queryKey: ['all_active_subs_directory'] });
              queryClient.invalidateQueries({ queryKey: ['class_roster'] });

              // Fetch the newly created payment details for instant sharing option
              const { data: newPayment, error: payError } = await supabaseClient
                .from('payments')
                .select('*, student:users!payments_student_id_fkey(full_name), class:classes(name, subject:subjects(name))')
                .eq('subscription_id', subscriptionId)
                .single();

              setIsRecordSheetOpen(false);

              if (!payError && newPayment) {
                Alert.alert(
                  'نجاح العملية',
                  `تم تسجيل عملية الدفع بنجاح.\nسند قبض رقم: ${newPayment.receipt_number}`,
                  [
                    {
                      text: 'مشاركة الوصل',
                      onPress: () => handleShareReceipt(newPayment),
                    },
                    { text: 'حسناً', style: 'cancel' },
                  ]
                );
              } else {
                Alert.alert('نجاح العملية', 'تم تسجيل الدفع وتفعيل الاشتراك بنجاح.');
              }
            } catch (err: any) {
              console.error(err);
              if (
                err.message?.includes('STUDENT_ALREADY_HAS_ACTIVE_SUBSCRIPTION') ||
                err.message?.includes('unique_active_student_class_subscription')
              ) {
                setSubmitError('هذا الطالب لديه اشتراك نشط بالفعل في هذا الفوج!');
              } else {
                setSubmitError(err.message || 'تعذر تسجيل الدفع.');
              }
            } finally {
              setIsSubmitting(false);
            }
          },
        },
      ]
    );
  };

  // Submit Expense
  const handleSubmitExpense = async () => {
    setExpenseError(null);
    if (!expenseTitle.trim()) {
      setExpenseError('الرجاء كتابة وصف المصروف.');
      return;
    }
    const parsedAmount = parseInt(expenseAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > 500000) {
      setExpenseError('الرجاء إدخال مبلغ صحيح.');
      return;
    }

    setExpenseSubmitting(true);
    try {
      // Insert new expense bound to the selected day's date
      const { error } = await supabaseClient.from('expenses').insert({
        title: expenseTitle.trim(),
        amount: parsedAmount,
        processed_by: user?.id || null,
        created_at: getAlgerianDateTimeStr(selectedDate),
      });

      if (error) throw error;

      setExpenseTitle('');
      setExpenseAmount('');
      setIsExpenseSheetOpen(false);
      
      // Invalidate query
      queryClient.invalidateQueries({ queryKey: ['daily_expenses'] });
      Alert.alert('نجاح العملية', 'تم تسجيل مصروف النفقات بنجاح.');
    } catch (err: any) {
      console.error(err);
      setExpenseError(err.message || 'تعذر تسجيل المصروف.');
    } finally {
      setExpenseSubmitting(false);
    }
  };

  // Submit Cash Closing
  const handleSubmitClosing = async () => {
    setClosingError(null);
    const parsedActual = parseInt(actualCash);
    if (isNaN(parsedActual) || parsedActual < 0) {
      setClosingError('الرجاء إدخال المبلغ الفعلي المتواجد في الصندوق بشكل صحيح.');
      return;
    }

    const computedDiff = parsedActual - netCash;

    Alert.alert(
      'تأكيد إقفال الصندوق 🔒',
      `بمجرد تأكيد إقفال الصندوق لهذا اليوم، لن تتمكن من إضافة أو تعديل أي معاملات مالية.\nالمتوقع: ${netCash} دج\nالفعلي: ${parsedActual} دج\nالفارق: ${computedDiff} دج`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'إقفال نهائي',
          onPress: async () => {
            setClosingSubmitting(true);
            try {
              const { error } = await supabaseClient.from('cash_closings').insert({
                closed_date: dateStr,
                expected_amount: netCash,
                actual_amount: parsedActual,
                difference: computedDiff,
                closed_by: user?.id,
                notes: closingNotes.trim() || null,
              });

              if (error) throw error;

              setIsClosingSheetOpen(false);
              setActualCash('');
              setClosingNotes('');

              // Refetch closing status
              queryClient.invalidateQueries({ queryKey: ['cash_closing'] });
              Alert.alert('تم الإقفال بنجاح', 'لقد تم إقفال وإمضاء صندوق هذا اليوم بنجاح بنجاح! 🔒');
            } catch (err: any) {
              console.error(err);
              setClosingError(err.message || 'تعذر إقفال الصندوق.');
            } finally {
              setClosingSubmitting(false);
            }
          },
        },
      ]
    );
  };

  // Reopen Cash Drawer (Super Admin only)
  const [isReopening, setIsReopening] = useState(false);

  const handleReopenCash = () => {
    if (userRole !== 'superadmin') {
      Alert.alert('خطأ في الصلاحيات', 'عذراً، فقط المدير العام (Super Admin) يمكنه إعادة فتح الصندوق.');
      return;
    }

    Alert.alert(
      'إعادة فتح الصندوق 🔓',
      `هل أنت متأكد من إعادة فتح الصندوق ليوم ${dateStr}؟ ستتمكن من تسجيل مقبوضات ونفقات جديدة.`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'إعادة فتح الصندوق',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsReopening(true);
              const { error } = await supabaseClient
                .from('cash_closings')
                .delete()
                .eq('closed_date', dateStr);

              if (error) throw error;

              // Refetch closing status and lists
              await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['cash_closing', dateStr] }),
                queryClient.invalidateQueries({ queryKey: ['daily_payments'] }),
                queryClient.invalidateQueries({ queryKey: ['daily_expenses'] }),
              ]);
              
              Alert.alert('نجاح', 'تم إعادة فتح الصندوق بنجاح.');
            } catch (err: any) {
              console.error(err);
              Alert.alert('خطأ في إعادة الفتح', err.message || 'تعذر إعادة فتح الصندوق.');
            } finally {
              setIsReopening(false);
            }
          },
        },
      ]
    );
  };

  // Submit custom Date Picker
  const handleJumpToCustomDate = () => {
    const day = parseInt(customDay);
    const month = parseInt(customMonth);
    const year = parseInt(customYear);

    if (isNaN(day) || day < 1 || day > 31 || isNaN(month) || month < 1 || month > 12 || isNaN(year) || year < 2024) {
      Alert.alert('خطأ', 'الرجاء إدخال تاريخ صحيح.');
      return;
    }

    const d = new Date(`${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}T12:00:00+01:00`);
    if (d.getTime() > Date.now()) {
      Alert.alert('تنبيه', 'لا يمكن الانتقال لتاريخ في المستقبل.');
      return;
    }

    setSelectedDate(d);
    setIsDatePickerOpen(false);
  };

  const renderTransactionRow = ({ item }: { item: any }) => {
    const isIncome = item.type === 'income';
    const transactionDate = new Date(item.created_at ? item.created_at.replace(' ', 'T') : Date.now());
    const algeriaTime = new Date(transactionDate.getTime() + 1 * 60 * 60 * 1000);
    const hours = String(algeriaTime.getUTCHours()).padStart(2, '0');
    const minutes = String(algeriaTime.getUTCMinutes()).padStart(2, '0');
    const timeStr = `${hours}:${minutes}`;

    if (isIncome) {
      const subjectName = item.class?.subject?.name || '';
      const className = item.class?.name || '';
      return (
        <View className="py-4 border-b border-slate-900/60 flex-row items-center justify-between">
          {/* 1. Left side: Share Receipt and Amount */}
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => handleShareReceipt(item)}
              className="w-8 h-8 rounded-full bg-emerald-950/40 border border-emerald-900/30 items-center justify-center active:opacity-60"
            >
              <Share2 size={13} color="#34d399" />
            </Pressable>
            
            <View className="items-start">
              <Text className="text-emerald-400 font-cairoBold text-[15px]">+{item.amount} دج</Text>
              <Text className="text-slate-500 font-cairo text-[10px] mt-0.5">{timeStr}</Text>
            </View>
          </View>

          {/* 2. Right side: Student Name and Details */}
          <View className="items-end flex-1 mr-4">
            <Text className="text-white font-cairoBold text-base text-right">
              {item.student?.full_name}
            </Text>
            <Text className="text-slate-400 font-cairo text-xs mt-1 text-right">
              مداخيل — {subjectName} {className ? `(${className})` : ''}
            </Text>
            
            <Text className="text-slate-500 font-cairo text-[10px] mt-1.5 text-right">
              سند: #{item.receipt_number} • بواسطة: {item.cashier?.full_name?.split(' ')[0] || 'غير معروف'}
            </Text>
          </View>

          {/* 3. Extreme Right: Visual category indicator */}
          <View className="w-2.5 h-2.5 rounded-full bg-emerald-500 ml-1" />
        </View>
      );
    } else {
      // Expense item
      return (
        <View className="py-4 border-b border-slate-900/60 flex-row items-center justify-between">
          {/* 1. Left side: Amount & Time */}
          <View className="items-start">
            <Text className="text-rose-400 font-cairoBold text-[15px]">-{item.amount} دج</Text>
            <Text className="text-slate-500 font-cairo text-[10px] mt-0.5">{timeStr}</Text>
          </View>

          {/* 2. Right side: Expense Title */}
          <View className="items-end flex-1 mr-4">
            <Text className="text-white font-cairoBold text-base text-right">
              {item.title}
            </Text>
            <Text className="text-slate-400 font-cairo text-xs mt-1 text-right">
              مصاريف ونفقات تشغيلية
            </Text>
            <Text className="text-slate-500 font-cairo text-[10px] mt-1.5 text-right">
              بواسطة: {item.cashier?.full_name?.split(' ')[0] || 'غير معروف'}
            </Text>
          </View>

          {/* 3. Extreme Right: Visual category indicator */}
          <View className="w-2.5 h-2.5 rounded-full bg-rose-500 ml-1" />
        </View>
      );
    }
  };

  return (
    <View className="flex-1 bg-slate-950 px-4 pt-3">
      {/* 1. Header: Day Navigation & simple selectors */}
      <View className="flex-row items-center justify-between bg-slate-900/60 border border-slate-850 p-3 rounded-2xl mb-4">
        <Pressable
          onPress={handleNextDay}
          disabled={isSelectedToday()}
          className={`w-9 h-9 rounded-xl items-center justify-center border border-slate-800 ${
            isSelectedToday() ? 'opacity-30 bg-slate-950' : 'bg-slate-900 active:opacity-60'
          }`}
        >
          <ChevronRight size={20} color="#cbd5e1" />
        </Pressable>

        <Pressable
          onPress={() => setIsDatePickerOpen(true)}
          className="flex-row items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 active:opacity-75"
        >
          <Calendar size={14} color="#64748b" />
          <Text className="text-slate-200 font-cairoBold text-sm">{formatSelectedDateArabic()}</Text>
        </Pressable>

        <Pressable
          onPress={handlePrevDay}
          className="w-9 h-9 rounded-xl items-center justify-center bg-slate-900 border border-slate-800 active:opacity-60"
        >
          <ChevronLeft size={20} color="#cbd5e1" />
        </Pressable>
      </View>

      {/* 2. Horizontal Quick Date Cards */}
      <View className="mb-4">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="flex-row gap-2"
          contentContainerStyle={{ paddingLeft: 2, paddingRight: 10 }}
        >
          {getQuickDays().map((qd) => {
            const isSel = dateStr === qd.dateStr;
            return (
              <Pressable
                key={qd.dateStr}
                onPress={() => setSelectedDate(qd.date)}
                style={[
                  {
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    borderRadius: 12,
                    borderWidth: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 8,
                    minWidth: 90,
                  },
                  isSel
                    ? {
                        backgroundColor: 'rgba(6, 78, 59, 0.4)',
                        borderColor: 'rgba(16, 185, 129, 0.8)',
                      }
                    : {
                        backgroundColor: 'rgba(15, 23, 42, 0.6)',
                        borderColor: '#1e293b',
                      },
                ]}
              >
                <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 10, color: isSel ? '#34d399' : '#64748b' }}>
                  {qd.dayOfWeek}
                </Text>
                <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 14, marginTop: 2, color: isSel ? '#ffffff' : '#cbd5e1' }}>
                  {qd.dayNum}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* 3. Three-way traffic light financial summary card */}
      {isSummaryExpanded ? (
        <GlassCard intensity="high" className="border border-slate-850 p-4.5 rounded-2xl mb-4">
          {/* Row 1: The Net Cash Big Display & Collapse button */}
          <Pressable 
            onPress={() => setIsSummaryExpanded(false)}
            className="flex-row items-center justify-between pb-3.5 border-b border-slate-850 active:opacity-75"
          >
            <View className="flex-row items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-850">
              <ChevronUp size={14} color="#64748b" />
              <Text className="text-slate-400 font-cairoBold text-[10px]">عرض أقل</Text>
            </View>

            <View className="items-end">
              <Text className="text-slate-400 font-cairo text-xs">الصافي في الصندوق (دج)</Text>
              <Text className={`font-cairoBold text-3xl mt-1 ${netCash >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {formatCurrency(netCash)} دج
              </Text>
            </View>
          </Pressable>

          {/* Row 2: Inflow and Outflow split */}
          <View className="flex-row justify-between pt-3">
            {/* Outflow (Red) */}
            <View className="flex-1 items-start pl-2">
              <View className="flex-row items-center gap-1.5 mb-1 justify-start">
                <ArrowDownRight size={14} color="#f43f5e" />
                <Text className="text-slate-400 font-cairo text-xs">المصاريف</Text>
              </View>
              <Text className="text-rose-400 font-cairoBold text-base">
                {formatCurrency(dailySpending)} دج
              </Text>
            </View>

            {/* Separation boundary */}
            <View className="w-[1px] bg-slate-850 self-stretch my-1" />

            {/* Inflow (Green) */}
            <View className="flex-1 items-end pr-2">
              <View className="flex-row items-center gap-1.5 mb-1 justify-end">
                <Text className="text-slate-400 font-cairo text-xs">المداخيل</Text>
                <ArrowUpRight size={14} color="#10b981" />
              </View>
              <Text className="text-emerald-400 font-cairoBold text-base">
                {formatCurrency(dailyIncome)} دج
              </Text>
            </View>
          </View>
        </GlassCard>
      ) : (
        <Pressable
          onPress={() => setIsSummaryExpanded(true)}
          className="bg-slate-900/60 border border-slate-850 px-4 py-3 rounded-2xl flex-row items-center justify-between mb-4 active:opacity-80"
        >
          <View className="flex-row items-center gap-1.5 bg-slate-950/40 border border-slate-850/50 px-2.5 py-1 rounded-lg">
            <ChevronDown size={14} color="#64748b" />
            <Text className="text-slate-400 font-cairoBold text-[10px]">التفاصيل</Text>
          </View>

          <View className="flex-row items-center gap-2">
            <Text className={`font-cairoBold text-lg ${netCash >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatCurrency(netCash)} دج
            </Text>
            <Text className="text-slate-400 font-cairo text-xs">صافي الصندوق:</Text>
          </View>
        </Pressable>
      )}

      {/* 4. Closed Day Security Banner */}
      {isClosed && (
        <View className="bg-amber-950/40 border border-amber-500/20 p-4 rounded-2xl mb-4">
          <View className="flex-row items-center justify-between">
            <View className="items-end flex-1 mr-3">
              <Text className="text-amber-400 font-cairoBold text-sm text-right">
                تم إقفال وإمضاء الصندوق لهذا اليوم 🔒
              </Text>
              <Text className="text-slate-400 font-cairo text-xs text-right mt-1.5" numberOfLines={2}>
                أقفل بواسطة: {closing.closed_user?.full_name || 'غير معروف'} • المبلغ المحسوب: {closing.actual_amount} دج • الفارق: {closing.difference} دج {closing.notes ? `(${closing.notes})` : ''}
              </Text>
            </View>
            <Lock size={20} color="#f59e0b" />
          </View>

          {userRole === 'superadmin' && (
            <View className="mt-3 border-t border-amber-500/10 pt-3 flex-row justify-start">
              <Pressable
                onPress={handleReopenCash}
                disabled={isReopening}
                style={({ pressed }) => [
                  { transform: [{ scale: pressed ? 0.98 : 1 }], opacity: pressed || isReopening ? 0.75 : 1 }
                ]}
                className="flex-row gap-1.5 items-center px-4 py-2 bg-amber-600 rounded-xl"
              >
                <Unlock size={14} color="white" />
                <Text className="text-white font-cairoBold text-xs">إعادة فتح الصندوق</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* 5. Main Chronological Ledger list */}
      <View className="flex-row items-center justify-end mb-3 mt-1">
        <Text className="text-slate-300 font-cairoBold text-base">سجل المعاملات اليومية</Text>
      </View>

      {errorPayments || errorExpenses ? (
        <ErrorBanner message="تعذر تحميل سجل المعاملات المالية اليومية." />
      ) : isLoadingPayments || isLoadingExpenses || isLoadingClosing ? (
        <View className="gap-3">
          {[1, 2, 3].map((n) => (
            <LoadingSkeleton key={n} height={85} />
          ))}
        </View>
      ) : combinedTransactions.length === 0 ? (
        <EmptyState
          title="لا توجد أي معاملات"
          description="لم يتم تسجيل أي مقبوضات مداخيل أو مصاريف نفقات لهذا اليوم بعد."
          icon={CreditCard}
        />
      ) : (
        <FlatList
          data={combinedTransactions}
          renderItem={renderTransactionRow}
          keyExtractor={(item) => `${item.type}-${item.id}`}
          contentContainerStyle={{ paddingBottom: 110 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* 6. Simple Action Floating Buttons Footer */}
      {!isClosed && (
        <View style={{ position: 'absolute', bottom: 16, left: 16, right: 16, flexDirection: 'row', gap: 12, backgroundColor: 'rgba(2, 6, 23, 0.8)', padding: 8, borderRadius: 16, borderWidth: 1, borderColor: '#0f172a' }}>
          <Pressable
            onPress={handleOpenExpenseSheet}
            className="flex-1 py-3.5 rounded-xl bg-rose-600 active:bg-rose-700 border border-rose-500 flex-row justify-center items-center gap-2"
          >
            <Plus size={16} color="#ffffff" />
            <Text className="text-white font-cairoBold text-sm">مصروف (-)</Text>
          </Pressable>

          <Pressable
            onPress={handleOpenRecordSheet}
            className="flex-1 py-3.5 rounded-xl bg-emerald-600 active:bg-emerald-700 border border-emerald-500 flex-row justify-center items-center gap-2"
          >
            <Plus size={16} color="#ffffff" />
            <Text className="text-white font-cairoBold text-sm">قبض (+)</Text>
          </Pressable>
        </View>
      )}

      {/* Sheet 1: Record Income Payment */}
      <BottomSheet
        isOpen={isRecordSheetOpen}
        onClose={() => setIsRecordSheetOpen(false)}
        title="تسجيل عملية دفع نقدية (+)"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {submitError && (
            <View className="bg-red-950/80 border border-red-800/60 p-3.5 rounded-xl mb-4">
              <Text className="text-red-400 font-cairo text-xs text-right">{submitError}</Text>
            </View>
          )}

          {!selectedStudent ? (
            <View>
              {/* Selector Mode Toggle */}
              <View className="flex-row bg-slate-900 border border-slate-850 p-1 rounded-xl mb-4">
                <Pressable
                  onPress={() => setPaymentSelectionMode('flat')}
                  className={`flex-1 py-2 rounded-lg items-center justify-center ${
                    paymentSelectionMode === 'flat' ? 'bg-slate-800 border border-slate-700/60' : ''
                  }`}
                >
                  <Text className={`font-cairoBold text-xs ${paymentSelectionMode === 'flat' ? 'text-emerald-400' : 'text-slate-400'}`}>
                    بحث مباشر عن طالب
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setPaymentSelectionMode('hierarchy')}
                  className={`flex-1 py-2 rounded-lg items-center justify-center ${
                    paymentSelectionMode === 'hierarchy' ? 'bg-slate-800 border border-slate-700/60' : ''
                  }`}
                >
                  <Text className={`font-cairoBold text-xs ${paymentSelectionMode === 'hierarchy' ? 'text-emerald-400' : 'text-slate-400'}`}>
                    تصفح حسب الأستاذ
                  </Text>
                </Pressable>
              </View>

              {paymentSelectionMode === 'hierarchy' ? (
                <View className="gap-4">
                  {/* Step 1: Select Teacher */}
                  {!drillTeacherId ? (
                    <View className="items-end">
                      <Text className="text-slate-400 font-cairoBold text-xs mb-2">1. اختر الأستاذ</Text>
                      <View className="w-full gap-2">
                        {activeTeachers.map((t) => (
                          <Pressable
                            key={t.id}
                            onPress={() => setDrillTeacherId(t.id)}
                            className="w-full bg-slate-900 border border-slate-800 p-3.5 rounded-xl items-end active:bg-slate-800"
                          >
                            <Text className="text-white font-cairoBold text-sm">الأستاذ: {t.full_name}</Text>
                          </Pressable>
                        ))}
                        {activeTeachers.length === 0 && (
                          <Text className="text-slate-500 font-cairo text-xs text-center py-4">
                            لا يوجد أساتذة لديهم أفواج دراسية نشطة حالياً.
                          </Text>
                        )}
                      </View>
                    </View>
                  ) : !drillClassId ? (
                    // Step 2: Select Class of this Teacher
                    <View className="items-end">
                      <View className="w-full flex-row justify-between items-center mb-3">
                        <Pressable
                          onPress={() => setDrillTeacherId('')}
                          className="flex-row items-center gap-1 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-850"
                        >
                          <ChevronLeft size={14} color="#64748b" />
                          <Text className="text-slate-400 font-cairo text-xs">تغيير الأستاذ</Text>
                        </Pressable>
                        <Text className="text-emerald-400 font-cairoBold text-xs text-right flex-1 ml-2">
                          الأستاذ المختار: {activeTeachers.find((t) => t.id === drillTeacherId)?.full_name}
                        </Text>
                      </View>

                      <Text className="text-slate-400 font-cairoBold text-xs mb-2">2. اختر الفوج الدراسي</Text>
                      <View className="w-full gap-2">
                        {classes
                          .filter((c) => c.teacher_id === drillTeacherId)
                          .map((cls) => (
                            <Pressable
                              key={cls.id}
                              onPress={() => setDrillClassId(cls.id)}
                              className="w-full bg-slate-900 border border-slate-800 p-3.5 rounded-xl items-end active:bg-slate-800"
                            >
                              <Text className="text-white font-cairoBold text-sm">
                                {cls.subject?.name || ''} ({cls.name})
                              </Text>
                            </Pressable>
                          ))}
                      </View>
                    </View>
                  ) : (
                    // Step 3: Select Enrolled Student in this Class
                    <View className="items-end">
                      <View className="w-full flex-row justify-between items-center mb-3">
                        <Pressable
                          onPress={() => setDrillClassId('')}
                          className="flex-row items-center gap-1 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-850"
                        >
                          <ChevronLeft size={14} color="#64748b" />
                          <Text className="text-slate-400 font-cairo text-xs">تغيير الفوج</Text>
                        </Pressable>
                        <Text className="text-emerald-400 font-cairoBold text-xs text-right flex-1 ml-2" numberOfLines={1}>
                          الفوج: {classes.find((c) => c.id === drillClassId)?.subject?.name} ({classes.find((c) => c.id === drillClassId)?.name})
                        </Text>
                      </View>

                      <Text className="text-slate-400 font-cairoBold text-xs mb-2">3. اختر الطالب</Text>
                      <View className="w-full gap-2">
                        {allEnrollments
                          .filter((e) => e.class_id === drillClassId)
                          .map((enr) => {
                            const std = enr.student;
                            if (!std) return null;
                            return (
                              <Pressable
                                key={std.id}
                                onPress={() => {
                                  setSelectedStudent({
                                    id: std.id,
                                    full_name: std.full_name,
                                    phone: std.phone,
                                  });
                                  setStudentSearchQuery(std.full_name);
                                  handleSelectClass(drillClassId);
                                }}
                                className="w-full bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex-row items-center justify-between active:bg-slate-800"
                              >
                                <Text className="text-slate-400 font-cairo text-xs">{std.phone}</Text>
                                <Text className="text-white font-cairoBold text-sm">{std.full_name}</Text>
                              </Pressable>
                            );
                          })}
                        {allEnrollments.filter((e) => e.class_id === drillClassId).length === 0 && (
                          <Text className="text-slate-500 font-cairo text-xs text-center py-4">
                            لا يوجد طلاب مسجلين في هذا الفوج حالياً.
                          </Text>
                        )}
                      </View>
                    </View>
                  )}
                </View>
              ) : (
                <View>
                  <Text className="text-slate-400 font-cairoBold text-xs mb-1.5 text-right">
                    البحث عن الطالب واختياره
                  </Text>
                  <View className="relative mb-4">
                    <TextInput
                      value={studentSearchQuery}
                      onChangeText={(txt) => setStudentSearchQuery(txt)}
                      placeholder="اكتب اسم الطالب أو رقم هاتفه..."
                      placeholderTextColor="#64748b"
                      className="bg-slate-900 border border-slate-800 text-white rounded-xl py-3 px-10 text-right font-cairo text-sm"
                    />
                    <View className="absolute right-3.5 top-3.5">
                      <Search size={16} color="#64748b" />
                    </View>
                  </View>

                  {!selectedStudent && filteredStudentsDropdown.length > 0 && (
                    <View className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden mb-4 max-h-[160px]">
                      <ScrollView keyboardShouldPersistTaps="handled">
                        {filteredStudentsDropdown.map((s) => (
                          <Pressable
                            key={s.id}
                            onPress={() => handleSelectStudent(s)}
                            className="border-b border-slate-800/50 p-3 flex-row items-center justify-between active:bg-slate-800"
                          >
                            <Text className="text-slate-400 font-cairo text-xs">{s.phone}</Text>
                            <Text className="text-white font-cairoBold text-sm">{s.full_name}</Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    </View>
                  )}
                </View>
              )}
            </View>
          ) : (
            <View>
              {/* Reset selections */}
              <Pressable
                onPress={() => {
                  setSelectedStudent(null);
                  setSelectedClassId('');
                  setPaymentAmount('');
                  setDrillTeacherId('');
                  setDrillClassId('');
                  setStudentSearchQuery('');
                }}
                className="bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl self-end mb-4 flex-row items-center gap-1.5 active:bg-slate-800"
              >
                <X size={12} color="#f43f5e" />
                <Text className="text-rose-400 font-cairoBold text-xs">إعادة اختيار الطالب</Text>
              </Pressable>

              {/* Selected Student Label */}
              <View className="bg-emerald-950/30 border border-emerald-800/40 p-3.5 rounded-xl mb-4 flex-row items-center justify-between">
                <Text className="text-emerald-500 font-cairo text-xs">{selectedStudent.phone}</Text>
                <View className="flex-row items-center gap-2">
                  <Text className="text-emerald-400 font-cairoBold text-sm">
                    {selectedStudent.full_name}
                  </Text>
                  <User size={14} color="#10b981" />
                </View>
              </View>

              {!selectedClassId ? (
                <>
                  <Text className="text-slate-400 font-cairoBold text-xs mb-1.5 text-right">
                    اختيار الفوج الدراسي (الأفواج المسجل فيها)
                  </Text>
                  {isLoadingStudentClasses ? (
                    <ActivityIndicator size="small" color="#10b981" className="my-2" />
                  ) : studentClasses.length === 0 ? (
                    <View className="bg-slate-900 border border-slate-800 p-4 rounded-xl mb-4">
                      <Text className="text-slate-400 font-cairo text-xs text-center">
                        هذا الطالب غير مسجل في أي فوج حالياً. يرجى تسجيله في قسم الطلاب أولاً.
                      </Text>
                    </View>
                  ) : (
                    <View className="flex-row flex-wrap gap-2 justify-end mb-4">
                      {studentClasses.map((c) => {
                        const isSelected = selectedClassId === c.id;
                        return (
                          <Pressable
                            key={c.id}
                            onPress={() => handleSelectClass(c.id)}
                            className={`px-3.5 py-2.5 rounded-xl border flex-row items-center gap-1.5 ${
                              isSelected
                                ? 'bg-emerald-600 border-emerald-500'
                                : 'bg-slate-900 border-slate-800 active:bg-slate-800'
                            }`}
                          >
                            {isSelected && <BookOpen size={12} color="#ffffff" />}
                            <Text className={`font-cairoBold text-xs ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                              {c.subject?.name} ({c.name})
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </>
              ) : (
                <View className="bg-blue-950/30 border border-blue-800/40 p-3.5 rounded-xl mb-4 flex-row items-center justify-between">
                  <Text className="text-blue-400 font-cairo text-xs">
                    سعر الفوج: {classes.find((c) => c.id === selectedClassId)?.price_per_8_sessions} دج
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <Text className="text-blue-400 font-cairoBold text-sm">
                      فوج: {classes.find((c) => c.id === selectedClassId)?.subject?.name} ({classes.find((c) => c.id === selectedClassId)?.name})
                    </Text>
                    <BookOpen size={14} color="#3b82f6" />
                  </View>
                </View>
              )}

              {selectedClassId && (
                <>
                  <Text className="text-slate-400 font-cairoBold text-xs mb-1.5 text-right">
                    المبلغ المدفوع (دج)
                  </Text>
                  <TextInput
                    value={paymentAmount}
                    onChangeText={setPaymentAmount}
                    keyboardType="numeric"
                    placeholder="مثال: 2500"
                    placeholderTextColor="#64748b"
                    className="bg-slate-900 border border-slate-800 text-white rounded-xl py-3.5 px-4 text-right font-cairoBold text-base mb-5"
                  />

                  <Pressable
                    onPress={handleSubmitPayment}
                    disabled={isSubmitting}
                    className={`bg-emerald-600 active:bg-emerald-700 py-3.5 rounded-xl items-center justify-center flex-row gap-2 ${
                      isSubmitting ? 'opacity-50' : ''
                    }`}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <CreditCard size={18} color="#ffffff" />
                        <Text className="text-white font-cairoBold text-sm">تسجيل وقبض المبلغ</Text>
                      </>
                    )}
                  </Pressable>
                </>
              )}
            </View>
          )}
        </ScrollView>
      </BottomSheet>

      {/* Sheet 2: Record Expense Spending */}
      <BottomSheet
        isOpen={isExpenseSheetOpen}
        onClose={() => setIsExpenseSheetOpen(false)}
        title="تسجيل مصروف نفقات جديد (-)"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {expenseError && (
            <View className="bg-red-950/80 border border-red-800/60 p-3.5 rounded-xl mb-4">
              <Text className="text-red-400 font-cairo text-xs text-right">{expenseError}</Text>
            </View>
          )}

          <View className="space-y-4">
            <View className="items-end">
              <Text className="text-slate-400 font-cairoBold text-xs mb-1.5">بيان المصروف (الوصف)</Text>
              <TextInput
                value={expenseTitle}
                onChangeText={setExpenseTitle}
                placeholder="مثال: شراء أوراق ومطبوعات، فواتير كهرباء..."
                placeholderTextColor="#64748b"
                className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-3 px-4 text-right font-cairo text-sm"
              />
            </View>

            <View className="items-end mt-4">
              <Text className="text-slate-400 font-cairoBold text-xs mb-1.5">قيمة المصروف (دج)</Text>
              <TextInput
                value={expenseAmount}
                onChangeText={setExpenseAmount}
                keyboardType="numeric"
                placeholder="مثال: 1500"
                placeholderTextColor="#64748b"
                className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-3 px-4 text-right font-cairoBold text-base"
              />
            </View>

            <Pressable
              onPress={handleSubmitExpense}
              disabled={expenseSubmitting}
              className={`w-full bg-rose-600 active:bg-rose-700 py-3.5 rounded-xl items-center justify-center flex-row gap-2 mt-6 ${
                expenseSubmitting ? 'opacity-50' : ''
              }`}
            >
              {expenseSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <ArrowDownRight size={18} color="#ffffff" />
                  <Text className="text-white font-cairoBold text-sm">تسجيل المصروف وتخصيمه</Text>
                </>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Sheet 3: Close Cash Drawer */}
      <BottomSheet
        isOpen={isClosingSheetOpen}
        onClose={() => setIsClosingSheetOpen(false)}
        title="قفل صندوق الخزينة اليومي 🔒"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {closingError && (
            <View className="bg-red-950/80 border border-red-800/60 p-3.5 rounded-xl mb-4">
              <Text className="text-red-400 font-cairo text-xs text-right">{closingError}</Text>
            </View>
          )}

          <View className="gap-4">
            {/* Show dynamic expectations */}
            <View className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl gap-3">
              <View className="flex-row justify-between">
                <Text className="text-emerald-400 font-cairoBold text-sm">{dailyIncome} دج</Text>
                <Text className="text-slate-400 font-cairo text-xs">إجمالي المقبوضات (المداخيل)</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-rose-400 font-cairoBold text-sm">{dailySpending} دج</Text>
                <Text className="text-slate-400 font-cairo text-xs">إجمالي المصاريف (النفقات)</Text>
              </View>
              <View className="h-[1px] bg-slate-850 my-1" />
              <View className="flex-row justify-between">
                <Text className="text-amber-400 font-cairoBold text-base">{netCash} دج</Text>
                <Text className="text-slate-300 font-cairoBold text-xs">المبلغ المتبقي المفترض في الصندوق</Text>
              </View>
            </View>

            {/* Input counted cash */}
            <View className="items-end mt-3">
              <Text className="text-slate-400 font-cairoBold text-xs mb-1.5">المبلغ الفعلي المتواجد حالياً في الصندوق (دج)</Text>
              <TextInput
                value={actualCash}
                onChangeText={setActualCash}
                keyboardType="numeric"
                placeholder="ادخل القيمة التي تم عدها يدوياً..."
                placeholderTextColor="#64748b"
                className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-3 px-4 text-right font-cairoBold text-base"
              />
            </View>

            {/* Real-time calculated difference indicator */}
            {actualCash !== '' && (
              <View className="flex-row justify-between items-center bg-slate-900 p-3.5 rounded-xl border border-slate-800">
                {difference === 0 ? (
                  <View className="bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-900">
                    <Text className="text-emerald-400 font-cairoBold text-xs">مطابق تماماً (0 دج)</Text>
                  </View>
                ) : difference < 0 ? (
                  <View className="bg-rose-950 px-2.5 py-1 rounded-full border border-rose-900">
                    <Text className="text-rose-400 font-cairoBold text-xs">عجز بقيمة {difference} دج</Text>
                  </View>
                ) : (
                  <View className="bg-blue-950 px-2.5 py-1 rounded-full border border-blue-900">
                    <Text className="text-blue-400 font-cairoBold text-xs">فائض بقيمة +{difference} دج</Text>
                  </View>
                )}
                <Text className="text-slate-400 font-cairo text-xs">الفارق المالي</Text>
              </View>
            )}

            <View className="items-end">
              <Text className="text-slate-400 font-cairoBold text-xs mb-1.5">ملاحظات التسوية (اختياري)</Text>
              <TextInput
                value={closingNotes}
                onChangeText={setClosingNotes}
                placeholder="اكتب أي ملاحظة تخص تسوية الصندوق والعجز/الفائض..."
                placeholderTextColor="#64748b"
                multiline
                numberOfLines={2}
                className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-3 px-4 text-right font-cairo text-sm"
              />
            </View>

            <Pressable
              onPress={handleSubmitClosing}
              disabled={closingSubmitting}
              className={`w-full bg-amber-600 active:bg-amber-700 py-3.5 rounded-xl items-center justify-center flex-row gap-2 mt-4 ${
                closingSubmitting ? 'opacity-50' : ''
              }`}
            >
              {closingSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Lock size={18} color="#ffffff" />
                  <Text className="text-white font-cairoBold text-sm">تأكيد وإقفال صندوق اليوم نهائياً</Text>
                </>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Sheet 4: Custom Date Picker Jump */}
      <BottomSheet
        isOpen={isDatePickerOpen}
        onClose={() => setIsDatePickerOpen(false)}
        title="انتقال لتاريخ مخصص"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="gap-5">
            <Text className="text-slate-400 font-cairo text-xs text-right">
              الرجاء تحديد تاريخ اليوم والشهر والسنة الذي ترغب في تصفح حساباته:
            </Text>

            <View className="flex-row gap-3">
              {/* Year */}
              <View className="flex-1 items-end">
                <Text className="text-slate-500 font-cairoBold text-[10px] mb-1">السنة</Text>
                <TextInput
                  value={customYear}
                  onChangeText={setCustomYear}
                  keyboardType="numeric"
                  placeholder="2026"
                  maxLength={4}
                  className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-3 px-3 text-center font-cairoBold text-sm"
                />
              </View>

              {/* Month */}
              <View className="flex-1 items-end">
                <Text className="text-slate-500 font-cairoBold text-[10px] mb-1">الشهر (1-12)</Text>
                <TextInput
                  value={customMonth}
                  onChangeText={setCustomMonth}
                  keyboardType="numeric"
                  placeholder="05"
                  maxLength={2}
                  className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-3 px-3 text-center font-cairoBold text-sm"
                />
              </View>

              {/* Day */}
              <View className="flex-1 items-end">
                <Text className="text-slate-500 font-cairoBold text-[10px] mb-1">اليوم (1-31)</Text>
                <TextInput
                  value={customDay}
                  onChangeText={setCustomDay}
                  keyboardType="numeric"
                  placeholder="24"
                  maxLength={2}
                  className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-3 px-3 text-center font-cairoBold text-sm"
                />
              </View>
            </View>

            <Pressable
              onPress={handleJumpToCustomDate}
              className="w-full bg-emerald-600 active:bg-emerald-700 py-3.5 rounded-xl items-center justify-center flex-row gap-2 mt-4"
            >
              <Calendar size={18} color="#ffffff" />
              <Text className="text-white font-cairoBold text-sm">عرض حسابات هذا التاريخ</Text>
            </Pressable>
          </View>
        </ScrollView>
      </BottomSheet>
    </View>
  );
}
