import React, { useState } from 'react';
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
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { normalizeAlgerianPhone } from '../../src/lib/utils';
import { useAuthSession } from '../../src/hooks/useAuthSession';
import { GlassCard } from '../../src/components/GlassCard';
import { StatusBadge } from '../../src/components/StatusBadge';
import { SearchBar } from '../../src/components/SearchBar';
import { BottomSheet } from '../../src/components/BottomSheet';
import { EmptyState } from '../../src/components/EmptyState';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import {
  Users,
  UserPlus,
  Phone,
  Lock,
  User,
  Plus,
  BookOpen,
  CreditCard,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Clipboard,
  AlertTriangle,
  CheckCircle,
  Clock,
  Search,
  Trash2,
} from 'lucide-react-native';

interface StudentItem {
  id: string;
  full_name: string;
  phone: string;
  role: 'student';
  is_active: boolean;
  created_at: string;
}

interface ClassItem {
  id: string;
  name: string;
  price_per_8_sessions: number;
  teacher_pay_per_student: number;
  teacher_id: string;
  subject_id?: string | null;
  teacher?: { full_name: string } | null;
  subject?: { name: string } | null;
}

interface EnrollmentItem {
  student_id: string;
  class_id: string;
  enrolled_at: string;
  class?: {
    id: string;
    name: string;
    price_per_8_sessions: number;
    teacher?: { full_name: string } | null;
    subject?: { name: string } | null;
  } | null;
}

interface SubscriptionItem {
  id: string;
  student_id: string;
  class_id: string;
  sessions_remaining: number;
  status: 'active' | 'completed';
  created_at: string;
}

export default function StudentsScreen() {
  const queryClient = useQueryClient();
  const { user, userRole } = useAuthSession();
  const isSuperAdmin = userRole === 'superadmin';

  // Navigation / Filter mode: 'hierarchy' (Teacher -> Class -> Students) or 'flat' (Quick Student Search)
  const [viewMode, setViewMode] = useState<'hierarchy' | 'flat'>('hierarchy');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Expanded IDs for hierarchy view
  const [expandedSubjectId, setExpandedSubjectId] = useState<string | null>(null);
  const [expandedTeacherId, setExpandedTeacherId] = useState<string | null>(null);
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);

  // Selected Student for Bottom Sheet details
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);

  // Bottom Sheets
  const [isRegisterSheetOpen, setIsRegisterSheetOpen] = useState(false);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState(false);

  // Form: Student Registration
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regInitialClassId, setRegInitialClassId] = useState<string>('');
  const [regSubjectId, setRegSubjectId] = useState('');
  const [regTeacherId, setRegTeacherId] = useState('');
  const [regError, setRegError] = useState<string | null>(null);
  const [regSubmitting, setRegSubmitting] = useState(false);

  // Form: Enroll Student
  const [enrollClassId, setEnrollClassId] = useState('');
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [enrollSubmitting, setEnrollSubmitting] = useState(false);

  // Form: Record Payment Inline
  const [paymentClassId, setPaymentClassId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState(false);

  // Change Group states
  const [isChangeGroupSheetOpen, setIsChangeGroupSheetOpen] = useState(false);
  const [changeGroupFromClassId, setChangeGroupFromClassId] = useState('');
  const [changeGroupToClassId, setChangeGroupToClassId] = useState('');
  const [changeGroupSubmitting, setChangeGroupSubmitting] = useState(false);
  const [changeGroupError, setChangeGroupError] = useState<string | null>(null);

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

  // Fetch all subjects
  const { data: subjects = [], isLoading: isLoadingSubjects } = useQuery<any[]>({
    queryKey: ['subjects_directory'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('subjects')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // 1. Fetch Students (Flat search list & backup)
  const { data: students = [], isLoading: isLoadingStudents, error: errorStudents, refetch: refetchStudents } = useQuery<StudentItem[]>({
    queryKey: ['students'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('users')
        .select('*')
        .eq('role', 'student')
        .order('full_name', { ascending: true });

      if (error) throw error;
      return data as StudentItem[];
    },
  });

  // 2. Fetch Teachers
  const { data: teachers = [], isLoading: isLoadingTeachers } = useQuery<any[]>({
    queryKey: ['teachers_list'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('users')
        .select('*')
        .eq('role', 'teacher')
        .order('full_name', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // 3. Fetch Active Classes
  const { data: classes = [] } = useQuery<ClassItem[]>({
    queryKey: ['active_classes'],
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

  // 4. Fetch all enrollments to group students under classes
  const { data: allEnrollments = [], isLoading: isLoadingEnrollments } = useQuery<any[]>({
    queryKey: ['all_enrollments_directory'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('student_classes')
        .select('*, student:users!student_classes_student_id_fkey(*)');
      if (error) throw error;
      return data;
    },
  });

  // 5. Fetch all active subscriptions to compute remaining sessions count
  const { data: allActiveSubs = [] } = useQuery<any[]>({
    queryKey: ['all_active_subs_directory'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('student_subscriptions')
        .select('*')
        .eq('status', 'active');
      if (error) throw error;
      return data;
    },
  });

  // 6. Fetch all timetable slots to format timetable description
  const { data: allSlots = [] } = useQuery<any[]>({
    queryKey: ['all_slots_directory'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('timetable_slots')
        .select('*')
        .order('day_of_week', { ascending: true })
        .order('start_time', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // 7. Fetch enrollments of currently selected student
  const { data: enrollments = [] } = useQuery<EnrollmentItem[]>({
    queryKey: ['enrollments', selectedStudent?.id],
    enabled: !!selectedStudent?.id,
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('student_classes')
        .select('*, class:classes(*, teacher:users!classes_teacher_id_fkey(full_name), subject:subjects(name))')
        .eq('student_id', selectedStudent?.id);

      if (error) throw error;
      return data as any[];
    },
  });

  // 8. Fetch subscriptions of currently selected student
  const { data: subscriptions = [] } = useQuery<SubscriptionItem[]>({
    queryKey: ['subscriptions', selectedStudent?.id],
    enabled: !!selectedStudent?.id,
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('student_subscriptions')
        .select('*')
        .eq('student_id', selectedStudent?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as SubscriptionItem[];
    },
  });

  // Format the days list to Arabic days
  const formatClassTimetable = (classId: string) => {
    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const classSlots = allSlots.filter((slot) => slot.class_id === classId);
    if (classSlots.length === 0) return 'لا يوجد مواعيد مجدولة';
    return classSlots
      .map((slot) => {
        const dayName = days[slot.day_of_week];
        const start = slot.start_time.substring(0, 5);
        const end = slot.end_time.substring(0, 5);
        return `${dayName} ${start}-${end}`;
      })
      .join(' | ');
  };

  // Filters subjects based on search query or teachers under them
  const filteredSubjects = subjects.filter((subject) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    
    // Check if subject name matches
    if (subject.name.toLowerCase().includes(q)) return true;
    
    // Check if any teacher teaching this subject matches the query
    const hasMatchingTeacher = teachers.some((t) => {
      const isAssociated = t.subject_id === subject.id || classes.some(c => c.subject_id === subject.id && c.teacher_id === t.id);
      return isAssociated && t.full_name.toLowerCase().includes(q);
    });
    
    return hasMatchingTeacher;
  });

  // Filters teachers or students based on search query
  const filteredTeachers = teachers.filter((t) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return t.full_name.toLowerCase().includes(q);
  });

  const filteredStudentsFlat = students.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return s.full_name.toLowerCase().includes(q) || s.phone.includes(q);
  });

  const activeTeachers = classes.reduce((acc: any[], cls: any) => {
    if (cls.teacher && !acc.some((t) => t.id === cls.teacher_id)) {
      acc.push({ id: cls.teacher_id, full_name: cls.teacher.full_name });
    }
    return acc;
  }, []);

  // Open Registration Sheet & auto-generate a 6-digit PIN
  const handleOpenRegister = () => {
    setRegName('');
    setRegPhone('');
    setRegInitialClassId('');
    setRegSubjectId('');
    setRegTeacherId('');
    setRegError(null);
    const pin = Math.floor(100000 + Math.random() * 900000).toString();
    setRegPin(pin);
    setIsRegisterSheetOpen(true);
  };

  // Submit Student Registration
  const handleRegisterSubmit = async () => {
    setRegError(null);

    if (!regName.trim()) {
      setRegError('الرجاء إدخال الاسم الكامل.');
      return;
    }

    const normalizedPhone = normalizeAlgerianPhone(regPhone);
    if (!normalizedPhone) {
      setRegError('رقم الهاتف غير صحيح. يجب أن يبدأ بـ 0 ويتكون من 10 أرقام (مثال: 0555123456).');
      return;
    }

    if (!regInitialClassId) {
      setRegError('الرجاء اختيار الفوج. يجب تسجيل الطالب في فوج واحد على الأقل.');
      return;
    }

    setRegSubmitting(true);
    try {
      const { data: newStudentId, error: createError } = await supabaseClient.rpc('create_new_user', {
        p_role: 'student',
        p_full_name: regName.trim(),
        p_pin: regPin,
        p_phone: normalizedPhone,
      });

      if (createError) throw createError;

      if (newStudentId && regInitialClassId) {
        const { error: enrollError } = await supabaseClient
          .from('student_classes')
          .insert([{ student_id: newStudentId, class_id: regInitialClassId }]);

        if (enrollError) throw enrollError;
      }

      Alert.alert(
        'نجاح التسجيل',
        `تم تسجيل الطالب الجديد بنجاح.\n\nالاسم: ${regName.trim()}\nرمز الدخول PIN: ${regPin}`,
        [{ text: 'حسناً' }]
      );

      setIsRegisterSheetOpen(false);
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['all_students'] });
      queryClient.invalidateQueries({ queryKey: ['all_enrollments_directory'] });
      queryClient.invalidateQueries({ queryKey: ['all_enrollments_payments'] });
    } catch (err: any) {
      console.error(err);
      if (err.code === '23505' || err.message?.includes('already exists')) {
        setRegError('رقم الهاتف هذا مسجل بالفعل لطالب آخر.');
      } else {
        setRegError(err.message || 'حدث خطأ غير متوقع أثناء التسجيل.');
      }
    } finally {
      setRegSubmitting(false);
    }
  };

  // Submit Class Enrollment
  const handleEnrollSubmit = async () => {
    setEnrollError(null);

    if (!enrollClassId) {
      setEnrollError('الرجاء اختيار الفوج/المادة.');
      return;
    }

    const isAlreadyEnrolled = enrollments.some((e) => e.class_id === enrollClassId);
    if (isAlreadyEnrolled) {
      setEnrollError('الطالب مسجل بالفعل في هذا الفوج.');
      return;
    }

    setEnrollSubmitting(true);
    try {
      const { error } = await supabaseClient
        .from('student_classes')
        .insert([{ student_id: selectedStudent?.id, class_id: enrollClassId }]);

      if (error) throw error;

      Alert.alert('نجاح', 'تم تسجيل الطالب في الفوج بنجاح.');
      setEnrollClassId('');
      queryClient.invalidateQueries({ queryKey: ['enrollments', selectedStudent?.id] });
      queryClient.invalidateQueries({ queryKey: ['all_enrollments_directory'] });
      queryClient.invalidateQueries({ queryKey: ['all_enrollments_payments'] });
    } catch (err: any) {
      console.error(err);
      setEnrollError(err.message || 'تعذر تسجيل الطالب في الفوج.');
    } finally {
      setEnrollSubmitting(false);
    }
  };

  // Delete Student
  const handleDeleteStudent = async () => {
    if (!selectedStudent) return;

    Alert.alert(
      'حذف الطالب',
      `هل أنت متأكد من حذف الطالب "${selectedStudent.full_name}" نهائياً؟ ستفقد كل بياناته، اشتراكاته وحضوره بالكامل.`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'نعم، احذف',
          style: 'destructive',
          onPress: async () => {
            setDeletingStudent(true);
            try {
              const { error } = await supabaseClient.rpc('delete_existing_user', {
                p_user_id: selectedStudent.id,
              });

              if (error) throw error;

              Alert.alert('نجاح', 'تم حذف الطالب بنجاح.');
              setIsDetailSheetOpen(false);
              queryClient.invalidateQueries({ queryKey: ['students'] });
              queryClient.invalidateQueries({ queryKey: ['all_students'] });
              queryClient.invalidateQueries({ queryKey: ['all_enrollments_directory'] });
              queryClient.invalidateQueries({ queryKey: ['all_enrollments_payments'] });
            } catch (err: any) {
              console.error(err);
              Alert.alert('خطأ', err.message || 'تعذر حذف الطالب.');
            } finally {
              setDeletingStudent(false);
            }
          },
        },
      ]
    );
  };

  // Execute Change Group / Group Transfer
  const handleExecuteChangeGroup = async () => {
    setChangeGroupError(null);

    if (!changeGroupFromClassId) {
      setChangeGroupError('الرجاء اختيار الفوج الحالي المراد تغييره.');
      return;
    }
    if (!changeGroupToClassId) {
      setChangeGroupError('الرجاء اختيار الفوج الجديد البديل.');
      return;
    }

    setChangeGroupSubmitting(true);
    try {
      const studentId = selectedStudent?.id;
      if (!studentId) throw new Error('الطالب غير محدد.');

      // 1. Check if already enrolled in the destination class (just in case)
      const isAlreadyInNewClass = enrollments.some(e => e.class_id === changeGroupToClassId);
      if (isAlreadyInNewClass) {
        setChangeGroupError('الطالب مسجل بالفعل في الفوج الجديد.');
        setChangeGroupSubmitting(false);
        return;
      }

      // 2. Perform updates
      // Update student_classes
      const { error: errClass } = await supabaseClient
        .from('student_classes')
        .update({ class_id: changeGroupToClassId })
        .eq('student_id', studentId)
        .eq('class_id', changeGroupFromClassId);

      if (errClass) throw errClass;

      // Update subscriptions
      const { error: errSub } = await supabaseClient
        .from('student_subscriptions')
        .update({ class_id: changeGroupToClassId })
        .eq('student_id', studentId)
        .eq('class_id', changeGroupFromClassId);

      if (errSub) console.warn('Sub update warn:', errSub);

      // Update payments
      const { error: errPay } = await supabaseClient
        .from('payments')
        .update({ class_id: changeGroupToClassId })
        .eq('student_id', studentId)
        .eq('class_id', changeGroupFromClassId);

      if (errPay) console.warn('Payment update warn:', errPay);

      // Update attendance_logs
      const { error: errAtt } = await supabaseClient
        .from('attendance_logs')
        .update({ class_id: changeGroupToClassId })
        .eq('student_id', studentId)
        .eq('class_id', changeGroupFromClassId);

      if (errAtt) console.warn('Attendance update warn:', errAtt);

      Alert.alert('نجاح', 'تم تغيير الفوج بنجاح ونقل جميع الاشتراكات والمدفوعات.');
      setIsChangeGroupSheetOpen(false);
      
      // Invalidate queries to refresh lists
      queryClient.invalidateQueries({ queryKey: ['enrollments', studentId] });
      queryClient.invalidateQueries({ queryKey: ['subscriptions', studentId] });
      queryClient.invalidateQueries({ queryKey: ['all_enrollments_directory'] });
      queryClient.invalidateQueries({ queryKey: ['all_enrollments_payments'] });
    } catch (err: any) {
      console.error(err);
      setChangeGroupError(err.message || 'تعذر تغيير الفوج.');
    } finally {
      setChangeGroupSubmitting(false);
    }
  };

  // Submit Inline Payment
  const handlePaymentSubmit = async () => {
    setPaymentError(null);

    if (!paymentClassId) {
      setPaymentError('الرجاء اختيار الفوج.');
      return;
    }

    const parsedAmount = parseInt(paymentAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > 50000) {
      setPaymentError('الرجاء إدخال مبلغ دفع صحيح بين 0 و 50,000 دج.');
      return;
    }

    setPaymentSubmitting(true);
    try {
      const { data: subscriptionId, error: rpcError } = await supabaseClient.rpc('record_cash_payment', {
        p_student_id: selectedStudent?.id,
        p_class_id: paymentClassId,
        p_amount: parsedAmount,
        p_processed_by: user?.id || null,
      });

      if (rpcError) throw rpcError;

      const { data: paymentData, error: payError } = await supabaseClient
        .from('payments')
        .select('receipt_number')
        .eq('subscription_id', subscriptionId)
        .single();

      if (payError) throw payError;

      const selectedClass = classes.find((c) => c.id === paymentClassId);
      const subjectName = selectedClass?.subject?.name || '';
      const levelName = selectedClass?.name || '';

      Alert.alert(
        'تم تسجيل الدفع',
        'تم تسجيل المبلغ وتجديد الاشتراك (8 حصص) بنجاح.',
        [
          {
            text: 'مشاركة عبر WhatsApp',
            onPress: () => {
              const formattedDate = safeFormatDate(new Date());
              const message = `سند قبض رقم: ${paymentData.receipt_number}\nالطالب: ${selectedStudent?.full_name}\nالمادة/الفوج: ${subjectName} (${levelName})\nالمبلغ: ${parsedAmount} دج\nالتاريخ: ${formattedDate}\nشكراً لكم على ثقتكم!`;
              const url = `whatsapp://send?text=${encodeURIComponent(message)}`;
              Linking.canOpenURL(url).then((supported) => {
                if (supported) {
                  Linking.openURL(url);
                } else {
                  Alert.alert('تنبيه', 'برنامج WhatsApp غير مثبت على هذا الجهاز.');
                }
              });
            },
          },
          {
            text: 'إغلاق',
            style: 'cancel',
          },
        ]
      );

      setIsPaymentFormOpen(false);
      setPaymentClassId('');
      setPaymentAmount('');
      queryClient.invalidateQueries({ queryKey: ['subscriptions', selectedStudent?.id] });
      queryClient.invalidateQueries({ queryKey: ['enrollments', selectedStudent?.id] });
      queryClient.invalidateQueries({ queryKey: ['all_active_subs_directory'] });
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes('STUDENT_ALREADY_HAS_ACTIVE_SUBSCRIPTION') || err.message?.includes('unique_active_student_class_subscription')) {
        setPaymentError('هذا الطالب لديه اشتراك نشط بالفعل في هذا الفوج!');
      } else {
        setPaymentError(err.message || 'تعذر معالجة الدفع.');
      }
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const handleOpenDetails = (student: StudentItem) => {
    setSelectedStudent(student);
    setIsDetailSheetOpen(true);
    setIsPaymentFormOpen(false);
    setEnrollClassId('');
    setPaymentClassId('');
  };

  const toggleSubjectExpanded = (subjectId: string) => {
    if (expandedSubjectId === subjectId) {
      setExpandedSubjectId(null);
      setExpandedTeacherId(null);
      setExpandedClassId(null);
    } else {
      setExpandedSubjectId(subjectId);
      setExpandedTeacherId(null);
      setExpandedClassId(null);
    }
  };

  const toggleTeacherExpanded = (teacherId: string) => {
    if (expandedTeacherId === teacherId) {
      setExpandedTeacherId(null);
      setExpandedClassId(null);
    } else {
      setExpandedTeacherId(teacherId);
      setExpandedClassId(null);
    }
  };

  const toggleClassExpanded = (classId: string) => {
    setExpandedClassId(expandedClassId === classId ? null : classId);
  };

  // Rendering for flat list
  const renderStudentItemFlat = ({ item }: { item: StudentItem }) => {
    return (
      <Pressable onPress={() => handleOpenDetails(item)} className="active:opacity-75 mb-4">
        <GlassCard intensity="medium" className="border border-slate-800/80 p-4">
          <View className="flex-row items-center justify-between">
            <ChevronRight size={20} color="#64748b" />
            <View className="items-end flex-1 mr-4">
              <Text className="text-white font-cairoBold text-base text-right">{item.full_name}</Text>
              <View className="flex-row items-center justify-end mt-1.5 gap-2">
                <Text className="text-slate-400 font-cairo text-xs">{item.phone}</Text>
                <Phone size={12} color="#64748b" />
              </View>
            </View>
            <View className="w-10 h-10 bg-slate-900 rounded-full items-center justify-center border border-slate-800">
              <User size={20} color="#10b981" />
            </View>
          </View>
        </GlassCard>
      </Pressable>
    );
  };

  return (
    <View className="flex-1 bg-slate-950 px-4 pt-4">
      {/* View Mode Toggle Segmented Control */}
      <View className="flex-row bg-slate-900 border border-slate-850 p-1 rounded-xl mb-4">
        <Pressable
          onPress={() => {
            setViewMode('flat');
            setSearchQuery('');
          }}
          className={`flex-1 py-2.5 rounded-lg items-center justify-center ${
            viewMode === 'flat' ? 'bg-slate-800 border border-slate-700/60' : ''
          }`}
        >
          <Text
            className={`font-cairoBold text-xs ${
              viewMode === 'flat' ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            بحث سريع عن طالب
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setViewMode('hierarchy');
            setSearchQuery('');
          }}
          className={`flex-1 py-2.5 rounded-lg items-center justify-center ${
            viewMode === 'hierarchy' ? 'bg-slate-800 border border-slate-700/60' : ''
          }`}
        >
          <Text
            className={`font-cairoBold text-xs ${
              viewMode === 'hierarchy' ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            تصفح حسب الأساتذة
          </Text>
        </Pressable>
      </View>

      {/* Search and Add Header */}
      <View className="flex-row items-center gap-3 mb-6">
        <Pressable
          onPress={handleOpenRegister}
          className="p-3 bg-emerald-600 active:bg-emerald-700 rounded-xl items-center justify-center border border-emerald-500 shadow-md shadow-emerald-950"
        >
          <UserPlus size={20} color="#ffffff" />
        </Pressable>
        <View className="flex-1">
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              viewMode === 'hierarchy'
                ? 'البحث عن مادة أو أستاذ...'
                : 'البحث عن طالب بالاسم أو الهاتف...'
            }
          />
        </View>
      </View>

      {/* Main Container */}
      {viewMode === 'hierarchy' ? (
        // HIERARCHICAL DRILLDOWN MODE
        isLoadingTeachers || isLoadingEnrollments || isLoadingSubjects ? (
          <View className="gap-3">
            {[1, 2, 3].map((n) => (
              <LoadingSkeleton key={n} height={70} />
            ))}
          </View>
        ) : filteredSubjects.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="لا توجد مواد"
            description="لم يتم العثور على أي مواد تطابق بحثك."
          />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
            {filteredSubjects.map((subject) => {
              const isSubjectExpanded = expandedSubjectId === subject.id;
              
              // Find teachers for this subject: either they have subject_id set, or they have an active class for this subject
              const subjectTeachers = teachers.filter((t) => {
                const isAssigned = t.subject_id === subject.id;
                const hasClass = classes.some((c) => c.subject_id === subject.id && c.teacher_id === t.id);
                return isAssigned || hasClass;
              });

              return (
                <View key={subject.id} className="mb-4">
                  {/* Subject Card */}
                  <Pressable
                    onPress={() => toggleSubjectExpanded(subject.id)}
                    className="active:opacity-90"
                  >
                    <GlassCard
                      intensity={isSubjectExpanded ? 'high' : 'medium'}
                      className={`border p-4 flex-row items-center justify-between rounded-xl ${
                        isSubjectExpanded ? 'border-emerald-500/40 bg-emerald-950/10' : 'border-slate-800/80'
                      }`}
                    >
                      <View className="flex-row items-center gap-2">
                        <View className="bg-slate-900/80 px-2.5 py-1 rounded-full border border-slate-800">
                          <Text className="text-slate-400 font-cairo text-[10px]">
                            {subjectTeachers.length} أساتذة
                          </Text>
                        </View>
                        <ChevronDown
                          size={18}
                          color="#64748b"
                          style={{
                            transform: [{ rotate: isSubjectExpanded ? '180deg' : '0deg' }],
                          }}
                        />
                      </View>

                      <View className="items-end flex-1 mr-4">
                        <Text className="text-white font-cairoBold text-base text-right">
                          المادة: {subject.name}
                        </Text>
                      </View>

                      <View className="w-10 h-10 bg-emerald-950/30 border border-emerald-900/40 rounded-full items-center justify-center">
                        <BookOpen size={20} color="#10b981" />
                      </View>
                    </GlassCard>
                  </Pressable>

                  {/* expanded subject teachers */}
                  {isSubjectExpanded && (
                    <View className="mr-4 ml-2 mt-2 pl-3 border-l border-slate-900 gap-2">
                      {subjectTeachers.length === 0 ? (
                        <View className="p-3 items-center bg-slate-900/20 rounded-xl">
                          <Text className="text-slate-500 font-cairo text-xs">
                            لا يوجد أساتذة مسجلين في هذه المادة حالياً
                          </Text>
                        </View>
                      ) : (
                        subjectTeachers.map((teacher) => {
                          const isTeacherExpanded = expandedTeacherId === teacher.id;
                          // Show only classes for this teacher AND this specific subject
                          const teacherClasses = classes.filter(
                            (c) => c.teacher_id === teacher.id && c.subject_id === subject.id
                          );

                          return (
                            <View key={teacher.id} className="mb-2">
                              {/* Teacher Card under Subject */}
                              <Pressable
                                onPress={() => toggleTeacherExpanded(teacher.id)}
                                className="active:opacity-85"
                              >
                                <View
                                  className={`bg-slate-900/60 border p-3 rounded-xl flex-row items-center justify-between ${
                                    isTeacherExpanded ? 'border-blue-500/30 bg-blue-950/5' : 'border-slate-850'
                                  }`}
                                >
                                  <View className="flex-row items-center gap-2">
                                    <View className="bg-slate-950 px-2 py-0.5 rounded-full border border-slate-800">
                                      <Text className="text-slate-400 font-cairoBold text-[10px]">
                                        {teacherClasses.length} أفواج
                                      </Text>
                                    </View>
                                    <ChevronDown
                                      size={14}
                                      color="#64748b"
                                      style={{
                                        transform: [{ rotate: isTeacherExpanded ? '180deg' : '0deg' }],
                                      }}
                                    />
                                  </View>

                                  <View className="items-end flex-1 mr-3">
                                    <Text className="text-white font-cairoBold text-sm text-right">
                                      الأستاذ: {teacher.full_name}
                                    </Text>
                                    <Text className="text-slate-400 font-cairo text-[10px] mt-0.5">
                                      {teacher.phone}
                                    </Text>
                                  </View>
                                </View>
                              </Pressable>

                              {/* expanded teacher classes under subject */}
                              {isTeacherExpanded && (
                                <View className="mr-3 ml-1 mt-2.5 gap-2 pl-3.5 border-l border-slate-900">
                                  {teacherClasses.length === 0 ? (
                                    <View className="p-3 items-center bg-slate-900/10 rounded-xl">
                                      <Text className="text-slate-500 font-cairo text-xs">
                                        لا توجد أفواج دراسية مسندة لهذا الأستاذ في هذه المادة
                                      </Text>
                                    </View>
                                  ) : (
                                    teacherClasses.map((cls) => {
                                      const isClassExpanded = expandedClassId === cls.id;
                                      const classEnrollments = allEnrollments.filter(
                                        (e) => e.class_id === cls.id
                                      );
                                      const timetableDescription = formatClassTimetable(cls.id);

                                      return (
                                        <View key={cls.id} className="mb-2">
                                          {/* Class Header Card */}
                                          <Pressable
                                            onPress={() => toggleClassExpanded(cls.id)}
                                            className="active:opacity-85"
                                          >
                                            <View
                                              className={`bg-slate-900/40 border border-slate-800/80 p-2.5 rounded-xl flex-row items-center justify-between ${
                                                isClassExpanded ? 'border-purple-500/30 bg-purple-950/5' : 'border-slate-850'
                                              }`}
                                            >
                                              <View className="flex-row items-center gap-2">
                                                <View className="bg-slate-950 px-1.5 py-0.5 rounded-full border border-slate-800">
                                                  <Text className="text-slate-400 font-cairoBold text-[9px]">
                                                    {classEnrollments.length} طلاب
                                                  </Text>
                                                </View>
                                                <ChevronDown
                                                  size={12}
                                                  color="#64748b"
                                                  style={{
                                                    transform: [{ rotate: isClassExpanded ? '180deg' : '0deg' }],
                                                  }}
                                                />
                                              </View>

                                              <View className="items-end flex-1 mr-2.5">
                                                <Text className="text-white font-cairoBold text-xs text-right">
                                                  الفوج: {cls.name}
                                                </Text>
                                                <View className="flex-row items-center gap-1 mt-0.5 justify-end">
                                                  <Text className="text-slate-500 font-cairo text-[9px] text-right flex-1" numberOfLines={1}>
                                                    {timetableDescription}
                                                  </Text>
                                                  <Clock size={8} color="#64748b" />
                                                </View>
                                              </View>
                                            </View>
                                          </Pressable>

                                          {/* Enrolled Students inside expanded class */}
                                          {isClassExpanded && (
                                            <View className="mr-3 ml-1 mt-2.5 gap-2 pl-3.5 border-l border-slate-900">
                                              {classEnrollments.length === 0 ? (
                                                <View className="p-3 items-center bg-slate-900/10 rounded-xl">
                                                  <Text className="text-slate-500 font-cairo text-xs">
                                                    لا يوجد طلاب مسجلين في هذا الفوج بعد
                                                  </Text>
                                                </View>
                                              ) : (
                                                classEnrollments.map((enr) => {
                                                  const student = enr.student;
                                                  if (!student) return null;

                                                  // Get active subscription
                                                  const activeSub = allActiveSubs.find(
                                                    (sub) =>
                                                      sub.student_id === student.id &&
                                                      sub.class_id === cls.id
                                                  );
                                                  const sessionsRemaining = activeSub
                                                    ? activeSub.sessions_remaining
                                                    : 0;

                                                  return (
                                                    <Pressable
                                                      key={student.id}
                                                      onPress={() => handleOpenDetails(student)}
                                                      className="active:opacity-80 bg-slate-900/35 border border-slate-850/60 p-3 rounded-xl flex-row items-center justify-between"
                                                    >
                                                      <View className="flex-row items-center gap-2">
                                                        <StatusBadge
                                                          status={
                                                            !activeSub
                                                              ? 'danger'
                                                              : sessionsRemaining <= 2
                                                              ? 'warning'
                                                              : 'success'
                                                          }
                                                          label={
                                                            !activeSub
                                                              ? 'غير مسدد'
                                                              : `${sessionsRemaining} حصص`
                                                          }
                                                        />
                                                      </View>

                                                      <View className="items-end mr-3 flex-1">
                                                        <Text className="text-white font-cairoBold text-xs text-right">
                                                          {student.full_name}
                                                        </Text>
                                                        <Text className="text-slate-500 font-cairo text-[10px] mt-0.5">
                                                          {student.phone}
                                                        </Text>
                                                      </View>

                                                      <View className="w-7 h-7 bg-slate-950 rounded-full border border-slate-900 items-center justify-center">
                                                        <User size={13} color="#64748b" />
                                                      </View>
                                                    </Pressable>
                                                  );
                                                })
                                              )}
                                            </View>
                                          )}
                                        </View>
                                      );
                                    })
                                  )}
                                </View>
                              )}
                            </View>
                          );
                        })
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        )
      ) : (
        // FLAT QUICK SEARCH MODE
        isLoadingStudents ? (
          <View className="gap-3">
            {[1, 2, 3].map((n) => (
              <LoadingSkeleton key={n} height={70} />
            ))}
          </View>
        ) : errorStudents ? (
          <ErrorBanner message="تعذر تحميل قائمة الطلاب." onRetry={refetchStudents} />
        ) : filteredStudentsFlat.length === 0 ? (
          <EmptyState
            icon={Users}
            title="لا يوجد طلاب"
            description="لم يتم العثور على أي طلاب يطابقون بحثك."
          />
        ) : (
          <FlatList
            data={filteredStudentsFlat}
            keyExtractor={(item) => item.id}
            renderItem={renderStudentItemFlat}
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
          />
        )
      )}

      {/* Sheet 1: Student Registration Form */}
      <BottomSheet
        isOpen={isRegisterSheetOpen}
        onClose={() => setIsRegisterSheetOpen(false)}
        title="تسجيل طالب جديد"
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView className="space-y-4 max-h-[500px]" showsVerticalScrollIndicator={false}>
            {regError && <ErrorBanner message={regError} className="mb-4" />}

            {/* Full Name */}
            <View className="space-y-1 items-end mb-4">
              <Text className="text-slate-400 font-cairoBold text-xs">الاسم الكامل</Text>
              <TextInput
                value={regName}
                onChangeText={setRegName}
                placeholder="أدخل اسم الطالب الكامل..."
                placeholderTextColor="#64748b"
                className="w-full text-right bg-slate-900 border border-slate-800 text-white rounded-xl px-4 py-3 font-cairo text-sm"
                style={{ writingDirection: 'rtl' }}
              />
            </View>

            {/* Phone */}
            <View className="space-y-1 items-end mb-4">
              <Text className="text-slate-400 font-cairoBold text-xs">رقم الهاتف (الجزائر)</Text>
              <TextInput
                value={regPhone}
                onChangeText={setRegPhone}
                placeholder="مثال: 0555123456"
                placeholderTextColor="#64748b"
                keyboardType="phone-pad"
                className="w-full text-right bg-slate-900 border border-slate-800 text-white rounded-xl px-4 py-3 font-cairo text-sm"
                style={{ writingDirection: 'rtl' }}
              />
            </View>

            {/* Auto-generated PIN code */}
            <View className="space-y-1 items-end mb-4">
              <Text className="text-slate-400 font-cairoBold text-xs">رمز الدخول المولد (PIN)</Text>
              <View className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-3 flex-row justify-between items-center">
                <Pressable
                  onPress={() => {
                    Alert.alert('نسخ الرمز', 'تم نسخ رمز الدخول PIN.');
                  }}
                  className="p-1 rounded bg-slate-900 border border-slate-800 active:opacity-75"
                >
                  <Clipboard size={16} color="#10b981" />
                </Pressable>
                <Text className="text-emerald-400 font-cairoBold text-lg tracking-wider font-mono">
                  {regPin}
                </Text>
              </View>
              <Text className="text-slate-500 font-cairo text-xs mt-1">
                سيرسل هذا الرمز للطالب للدخول للتطبيق.
              </Text>
            </View>

            {/* Required Class Enrollment */}
            <View className="space-y-2 mb-6 items-end w-full">
              <Text className="text-orange-400 font-cairoBold text-xs mb-1">تسجيل في فوج (إجباري) *</Text>
              
              {!regInitialClassId ? (
                // NOT YET SELECTED
                !regSubjectId ? (
                  // Step 1: Select Subject
                  <View className="w-full gap-2">
                    <Text className="text-slate-500 font-cairo text-[11px] text-right mb-1">اختر المادة أولاً للفلترة:</Text>
                    <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                      {subjects.map((sub: any) => (
                        <Pressable
                          key={sub.id}
                          onPress={() => setRegSubjectId(sub.id)}
                          className="w-full bg-slate-900 border border-slate-800 p-3 mb-2 rounded-xl items-end active:bg-slate-800"
                        >
                          <Text className="text-white font-cairoBold text-xs">{sub.name}</Text>
                        </Pressable>
                      ))}
                    </ScrollView>

                  </View>
                ) : !regTeacherId ? (
                  // Step 2: Select Teacher of this Subject
                  <View className="w-full gap-2">
                    <View className="flex-row justify-between items-center w-full mb-1">
                      <Pressable
                        onPress={() => {
                          setRegSubjectId('');
                          setRegTeacherId('');
                        }}
                        className="flex-row items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800"
                      >
                        <ChevronLeft size={12} color="#64748b" />
                        <Text className="text-slate-400 font-cairo text-[10px]">تغيير المادة</Text>
                      </Pressable>
                      <Text className="text-emerald-400 font-cairoBold text-[10px]">
                        المادة المختارة: {subjects.find((s: any) => s.id === regSubjectId)?.name}
                      </Text>
                    </View>

                    <Text className="text-slate-500 font-cairo text-[11px] text-right mb-1">اختر الأستاذ:</Text>
                    <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                      {teachers
                        .filter((t) => {
                          const isAssigned = t.subject_id === regSubjectId;
                          const hasClass = classes.some((c) => c.subject_id === regSubjectId && c.teacher_id === t.id);
                          return isAssigned || hasClass;
                        })
                        .map((t: any) => (
                          <Pressable
                            key={t.id}
                            onPress={() => setRegTeacherId(t.id)}
                            className="w-full bg-slate-900 border border-slate-800 p-3 mb-2 rounded-xl items-end active:bg-slate-800"
                          >
                            <Text className="text-white font-cairoBold text-xs">الأستاذ: {t.full_name}</Text>
                          </Pressable>
                        ))}
                    </ScrollView>
                  </View>
                ) : (
                  // Step 3: Select Class of this Teacher & Subject
                  <View className="w-full gap-2">
                    <View className="flex-row justify-between items-center w-full mb-1">
                      <Pressable
                        onPress={() => setRegTeacherId('')}
                        className="flex-row items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800"
                      >
                        <ChevronLeft size={12} color="#64748b" />
                        <Text className="text-slate-400 font-cairo text-[10px]">تغيير الأستاذ</Text>
                      </Pressable>
                      <Text className="text-emerald-400 font-cairoBold text-[10px]">
                        الأستاذ المختار: {teachers.find((t: any) => t.id === regTeacherId)?.full_name}
                      </Text>
                    </View>
                    
                    <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                      {classes
                        .filter((c) => c.teacher_id === regTeacherId && c.subject_id === regSubjectId)
                        .map((cls) => (
                          <Pressable
                            key={cls.id}
                            onPress={() => setRegInitialClassId(cls.id)}
                            className="w-full bg-slate-900 border border-slate-800 p-3 mb-2 rounded-xl items-end active:bg-slate-800"
                          >
                            <Text className="text-white font-cairoBold text-xs">
                              {cls.name}
                            </Text>
                          </Pressable>
                        ))}
                    </ScrollView>
                  </View>
                )
              ) : (
                // CLASS ALREADY SELECTED
                <View className="w-full bg-emerald-950/30 border border-emerald-800/40 p-3 rounded-xl flex-row items-center justify-between">
                  <Pressable
                    onPress={() => {
                      setRegInitialClassId('');
                      setRegSubjectId('');
                      setRegTeacherId('');
                    }}
                    className="bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg active:bg-slate-800"
                  >
                    <Text className="text-rose-400 font-cairoBold text-[10px]">تغيير الفوج</Text>
                  </Pressable>
                  <View className="flex-row items-center gap-2 flex-1 justify-end ml-3">
                    <Text className="text-emerald-400 font-cairoBold text-xs text-right" numberOfLines={1}>
                      {classes.find((c) => c.id === regInitialClassId)?.subject?.name} (
                      {classes.find((c) => c.id === regInitialClassId)?.name}) - الأستاذ:{' '}
                      {classes.find((c) => c.id === regInitialClassId)?.teacher?.full_name}
                    </Text>
                    <CheckCircle size={14} color="#10b981" />
                  </View>
                </View>
              )}
            </View>

            {/* Action Button */}
            <Pressable
              onPress={handleRegisterSubmit}
              disabled={regSubmitting}
              className="w-full py-4 bg-emerald-600 active:bg-emerald-700 disabled:bg-slate-800 rounded-xl items-center justify-center border border-emerald-500"
            >
              {regSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-white font-cairoBold text-base">تسجيل وحفظ</Text>
              )}
            </Pressable>
          </ScrollView>
        </TouchableWithoutFeedback>
      </BottomSheet>

      {/* Sheet 2: Student Details, Enrollments, Subscriptions */}
      <BottomSheet
        isOpen={isDetailSheetOpen}
        onClose={() => setIsDetailSheetOpen(false)}
        title={selectedStudent?.full_name || 'تفاصيل الطالب'}
      >
        <ScrollView className="max-h-[600px] pb-10" showsVerticalScrollIndicator={false}>
          {/* Main Info Card */}
          <GlassCard intensity="low" className="border border-slate-800 p-4 mb-6">
            <View className="space-y-3">
              <View className="flex-row justify-between items-center border-b border-slate-800/80 pb-2">
                <Text className="text-white font-cairo text-sm">{selectedStudent?.phone}</Text>
                <Text className="text-slate-400 font-cairoBold text-xs">رقم الهاتف</Text>
              </View>
              <View className="flex-row justify-between items-center pt-1">
                <Text className="text-slate-400 font-cairo text-xs">
                  {selectedStudent?.created_at ? safeFormatDate(selectedStudent.created_at) : ''}
                </Text>
                <Text className="text-slate-400 font-cairoBold text-xs">تاريخ التسجيل</Text>
              </View>
            </View>
          </GlassCard>



          {/* Inline Payment Form Toggle */}
          <Pressable
            onPress={() => setIsPaymentFormOpen(!isPaymentFormOpen)}
            className="w-full mb-6 py-3 px-4 bg-blue-600/10 border border-blue-500/30 rounded-xl flex-row justify-between items-center active:opacity-75"
          >
            <CreditCard size={18} color="#3b82f6" />
            <Text className="text-blue-400 font-cairoBold text-sm">تسجيل عملية دفع كاش جديد</Text>
          </Pressable>

          {/* Payments recording interface */}
          {isPaymentFormOpen && (
            <View className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 mb-6">
              <Text className="text-white font-cairoBold text-sm text-right mb-4">دفع جديد للطالب</Text>
              {paymentError && <ErrorBanner message={paymentError} className="mb-4" />}

              {/* Class Selector for Payment */}
              <View className="space-y-1 items-end mb-4">
                <Text className="text-slate-400 font-cairoBold text-xs">اختر الفوج</Text>
                <View className="w-full border border-slate-800 rounded-xl bg-slate-950 overflow-hidden">
                  {enrollments.length === 0 ? (
                    <View className="p-4 items-center">
                      <Text className="text-slate-500 font-cairo text-xs">الطالب غير مسجل في أي فوج حالياً</Text>
                    </View>
                  ) : (
                    <ScrollView style={{ maxHeight: 120 }} nestedScrollEnabled>
                      {enrollments.map((enr) => {
                        const isSelected = paymentClassId === enr.class_id;
                        return (
                           <Pressable
                             key={enr.class_id}
                             onPress={() => {
                               setPaymentClassId(enr.class_id);
                               const cl = classes.find((c) => c.id === enr.class_id);
                               if (cl) setPaymentAmount(cl.price_per_8_sessions.toString());
                             }}
                             className={`p-3 border-b border-slate-800 items-end flex-row justify-between ${
                               isSelected ? 'bg-blue-950/30' : ''
                             }`}
                           >
                             {isSelected && <CheckCircle size={16} color="#3b82f6" />}
                             <Text className="text-white font-cairo text-xs text-right flex-1 ml-2">
                               {enr.class?.subject?.name || ''} - {enr.class?.name || ''}
                             </Text>
                           </Pressable>
                        );
                      })}
                    </ScrollView>
                  )}
                </View>
              </View>

              {/* Amount input */}
              <View className="space-y-1 items-end mb-4">
                <Text className="text-slate-400 font-cairoBold text-xs">المبلغ المدفوع (دج)</Text>
                <TextInput
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                  placeholder="أدخل قيمة المبلغ..."
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                  className="w-full text-right bg-slate-950 border border-slate-800 text-white rounded-xl px-4 py-2.5 font-cairo text-sm"
                  style={{ writingDirection: 'rtl' }}
                />
              </View>

              {/* Action */}
              <Pressable
                onPress={handlePaymentSubmit}
                disabled={paymentSubmitting || !paymentClassId}
                className="w-full py-3 bg-blue-600 active:bg-blue-700 disabled:bg-slate-800 rounded-xl items-center justify-center border border-blue-500"
              >
                {paymentSubmitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text className="text-white font-cairoBold text-sm">تأكيد عملية القبض وتجديد الاشتراك</Text>
                )}
              </Pressable>
            </View>
          )}

          {/* Section: Subscriptions */}
          <Text className="text-white font-cairoBold text-sm text-right mb-3">الاشتراكات وحصص الرصيد</Text>
          <View className="mb-6">
            {subscriptions.length === 0 ? (
              <View className="p-4 items-center bg-slate-900/30 rounded-xl border border-slate-900">
                <Text className="text-slate-500 font-cairo text-xs">لا توجد اشتراكات مسجلة بعد لهذا الطالب.</Text>
              </View>
            ) : (
              subscriptions.map((sub) => {
                const associatedClass = classes.find((c) => c.id === sub.class_id);
                const classLabel = associatedClass
                  ? `${associatedClass.subject?.name || ''} - ${associatedClass.name}`
                  : 'فوج غير معروف';
                const isOutOfCredits = sub.sessions_remaining === 0;

                return (
                  <View key={sub.id} className="p-3 bg-slate-900 border border-slate-800 rounded-xl mb-3 flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2">
                      <StatusBadge
                        status={isOutOfCredits ? 'danger' : 'success'}
                        label={isOutOfCredits ? 'منتهي' : 'نشط'}
                      />
                      <Text className="text-slate-400 font-cairo text-xs">({sub.sessions_remaining}/8 حصص)</Text>
                    </View>
                    <Text className="text-white font-cairoBold text-xs text-right">{classLabel}</Text>
                  </View>
                );
              })
            )}
          </View>

          {/* Section: Enrollments List */}
          <Text className="text-white font-cairoBold text-sm text-right mb-3">الأفواج المسجل فيها</Text>
          <View className="mb-6">
            {enrollments.length === 0 ? (
              <View className="p-4 items-center bg-slate-900/30 rounded-xl border border-slate-900">
                <Text className="text-slate-500 font-cairo text-xs">الطالب غير مقيد في أي فوج حالياً.</Text>
              </View>
            ) : (
              enrollments.map((enr) => {
                const subForClass = subscriptions.find((s) => s.class_id === enr.class_id && s.status === 'active');
                const hasCredits = subForClass ? subForClass.sessions_remaining > 0 : false;

                return (
                  <View key={enr.class_id} className="p-3 bg-slate-900 border border-slate-800 rounded-xl mb-3 flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2">
                      {hasCredits ? (
                        <CheckCircle size={16} color="#10b981" />
                      ) : (
                        <View className="flex-row items-center gap-1">
                          <Text className="text-rose-400 font-cairo text-xs">بحاجة لتسديد</Text>
                          <AlertTriangle size={14} color="#f43f5e" />
                        </View>
                      )}
                    </View>
                    <View className="items-end">
                      <Text className="text-white font-cairoBold text-xs">{enr.class?.subject?.name || ''} - {enr.class?.name || ''}</Text>
                      <Text className="text-slate-400 font-cairo text-[10px] mt-0.5">الأستاذ: {enr.class?.teacher?.full_name || 'مجهول'}</Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>



          {/* Action Buttons: Delete & Change Group */}
          <View className="flex-row gap-3 w-full mt-6 mb-6">
            {isSuperAdmin && (
              <Pressable
                onPress={handleDeleteStudent}
                disabled={deletingStudent}
                className="flex-1 py-3.5 rounded-xl bg-rose-600/10 border border-rose-500/30 flex-row justify-center items-center gap-2 active:opacity-75"
              >
                {deletingStudent ? (
                  <ActivityIndicator size="small" color="#f43f5e" />
                ) : (
                  <Trash2 size={16} color="#f43f5e" />
                )}
                <Text className="text-rose-400 font-cairoBold text-sm">حذف الطالب</Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => {
                // Initialize change group values
                if (enrollments.length > 0) {
                  setChangeGroupFromClassId(enrollments[0].class_id);
                } else {
                  setChangeGroupFromClassId('');
                }
                setChangeGroupToClassId('');
                setChangeGroupError(null);
                setIsChangeGroupSheetOpen(true);
              }}
              className="flex-1 py-3.5 rounded-xl bg-blue-600/10 border border-blue-500/30 flex-row justify-center items-center gap-2 active:opacity-75"
            >
              <Users size={16} color="#3b82f6" />
              <Text className="text-blue-400 font-cairoBold text-sm">إختر الفوج</Text>
            </Pressable>
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Sheet 3: Change Group Bottom Sheet */}
      <BottomSheet
        isOpen={isChangeGroupSheetOpen}
        onClose={() => setIsChangeGroupSheetOpen(false)}
        title="تغيير فوج الطالب"
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View className="pb-10">
            {changeGroupError && <ErrorBanner message={changeGroupError} className="mb-4" />}

            {/* Step 1: Select Current Group to Change */}
            <View className="space-y-1 items-end mb-5">
              <Text className="text-slate-400 font-cairoBold text-xs mb-1">الفوج الحالي المراد تغييره</Text>
              <View className="w-full border border-slate-800 rounded-xl bg-slate-950 overflow-hidden">
                {enrollments.length === 0 ? (
                  <View className="p-4 items-center">
                    <Text className="text-rose-400 font-cairo text-xs">الطالب غير مسجل في أي فوج حالياً</Text>
                  </View>
                ) : (
                  <ScrollView style={{ maxHeight: 120 }} nestedScrollEnabled>
                    {enrollments.map((enr) => {
                      const isSelected = changeGroupFromClassId === enr.class_id;
                      return (
                        <Pressable
                          key={enr.class_id}
                          onPress={() => {
                            setChangeGroupFromClassId(enr.class_id);
                            setChangeGroupError(null);
                          }}
                          className={`p-3 border-b border-slate-800 items-end flex-row justify-between ${
                            isSelected ? 'bg-blue-950/30' : ''
                          }`}
                        >
                          {isSelected && <CheckCircle size={16} color="#3b82f6" />}
                          <Text className="text-white font-cairo text-xs text-right flex-1 ml-2">
                            {enr.class?.subject?.name || ''} - {enr.class?.name || ''} ({enr.class?.teacher?.full_name || 'مجهول'})
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            </View>

            {/* Step 2: Select New Group to Change to */}
            <View className="space-y-1 items-end mb-6">
              <Text className="text-slate-400 font-cairoBold text-xs mb-1">الفوج الجديد البديل (جميع الأفواج الأخرى)</Text>
              <View className="w-full border border-slate-800 rounded-xl bg-slate-950 overflow-hidden">
                <ScrollView style={{ maxHeight: 160 }} nestedScrollEnabled>
                  {classes
                    .filter((c) => !enrollments.some((e) => e.class_id === c.id))
                    .map((cls) => {
                      const isSelected = changeGroupToClassId === cls.id;
                      return (
                        <Pressable
                          key={cls.id}
                          onPress={() => {
                            setChangeGroupToClassId(cls.id);
                            setChangeGroupError(null);
                          }}
                          className={`p-3 border-b border-slate-800 items-end flex-row justify-between ${
                            isSelected ? 'bg-emerald-950/30' : ''
                          }`}
                        >
                          {isSelected && <CheckCircle size={16} color="#10b981" />}
                          <Text className="text-white font-cairo text-xs text-right flex-1 ml-2">
                            {cls.subject?.name || ''} - {cls.name} ({cls.teacher?.full_name || 'مجهول'})
                          </Text>
                        </Pressable>
                      );
                    })}
                  {classes.filter((c) => !enrollments.some((e) => e.class_id === c.id)).length === 0 && (
                    <View className="p-4 items-center">
                      <Text className="text-slate-500 font-cairo text-xs">لا توجد أفواج أخرى متاحة حالياً</Text>
                    </View>
                  )}
                </ScrollView>
              </View>
            </View>

            {/* Actions */}
            <View className="flex-row gap-3 w-full">
              <Pressable
                onPress={() => setIsChangeGroupSheetOpen(false)}
                disabled={changeGroupSubmitting}
                className="flex-1 py-3.5 rounded-xl bg-slate-900 border border-slate-800 justify-center items-center"
              >
                <Text className="text-slate-300 font-cairoBold text-sm">إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleExecuteChangeGroup}
                disabled={changeGroupSubmitting || !changeGroupFromClassId || !changeGroupToClassId}
                className="flex-1 py-3.5 rounded-xl bg-blue-600 active:bg-blue-700 disabled:bg-slate-800 justify-center items-center flex-row gap-2 border border-blue-500"
              >
                {changeGroupSubmitting && <ActivityIndicator size="small" color="white" />}
                <Text className="text-white font-cairoBold text-sm">تأكيد التغيير</Text>
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </BottomSheet>
    </View>
  );
}
