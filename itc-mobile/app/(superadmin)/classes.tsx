import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  TextInput,
  Switch,
  Alert,
  ActivityIndicator,
  Keyboard,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase as supabaseClient } from '../../src/lib/supabase';
import { GlassCard } from '../../src/components/GlassCard';
import { StatusBadge } from '../../src/components/StatusBadge';
import { SearchBar } from '../../src/components/SearchBar';
import { BottomSheet } from '../../src/components/BottomSheet';
import { EmptyState } from '../../src/components/EmptyState';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import { BookOpen, Folder, Home, Plus, Trash2, Edit2, User, DollarSign, Users, ChevronDown, Check, Sparkles } from 'lucide-react-native';

const PALETTE_COLORS = [
  '#3b82f6', '#1d4ed8', '#1e40af', // Blues
  '#ef4444', '#b91c1c', '#991b1b', // Reds
  '#10b981', '#047857', '#065f46', // Greens
  '#f59e0b', '#b45309', '#92400e', // Ambers/Browns
  '#8b5cf6', '#6d28d9', '#5b21b6', // Violets
  '#ec4899', '#be123c', '#9d174d', // Pinks
  '#06b6d4', '#0891b2', '#0e7490', // Cyans
  '#f97316', '#c2410c', '#9a3412', // Oranges
];

const hslToHex = (h: number, s: number, l: number) => {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

const getDeterministicColor = (str: string) => {
  if (!str || !str.trim()) return '#3b82f6';
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return hslToHex(hue, 70, 55);
};

interface ClassItem {
  id: string;
  name: string;
  teacher_id: string | null;
  subject_id: string | null;
  price_per_8_sessions: number;
  teacher_pay_per_student: number;
  is_active: boolean;
  teacher?: { full_name: string } | null;
  subject?: { name: string } | null;
  color?: string;
}

interface SubjectItem {
  id: string;
  name: string;
}

interface RoomItem {
  id: string;
  name: string;
  capacity: number;
}

interface TeacherItem {
  id: string;
  full_name: string;
  is_active: boolean;
}

export default function ClassesScreen() {
  const queryClient = useQueryClient();

  // Segment Tabs: 'classes' | 'subjects'
  const [activeTab, setActiveTab] = useState<'classes' | 'subjects'>('classes');
  const [searchQuery, setSearchQuery] = useState('');

  // Filters for classes
  const [filterTeacherId, setFilterTeacherId] = useState<string | null>(null);
  const [filterSubjectId, setFilterSubjectId] = useState<string | null>(null);
  const [isFilterTeacherSheetOpen, setIsFilterTeacherSheetOpen] = useState(false);
  const [isFilterSubjectSheetOpen, setIsFilterSubjectSheetOpen] = useState(false);

  // Bottom Sheets
  const [isClassSheetOpen, setIsClassSheetOpen] = useState(false);
  const [isSubjectSheetOpen, setIsSubjectSheetOpen] = useState(false);
  const [isRoomSheetOpen, setIsRoomSheetOpen] = useState(false);

  // Editing items
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);

  // Form states - Class
  const [className, setClassName] = useState('');
  const [classSubjectId, setClassSubjectId] = useState<string | null>(null);
  const [classTeacherId, setClassTeacherId] = useState<string | null>(null);
  const [classPrice, setClassPrice] = useState('2500');
  const [classTeacherPay, setClassTeacherPay] = useState('1000');
  const [classIsActive, setClassIsActive] = useState(true);
  const [classColor, setClassColor] = useState('#3b82f6');
  const [isColorAuto, setIsColorAuto] = useState(true);

  // Form states - Subject
  const [subjectName, setSubjectName] = useState('');

  // Form states - Room
  const [roomName, setRoomName] = useState('');
  const [roomCapacity, setRoomCapacity] = useState('15');

  // Selectors Expand States
  const [showSubjectPicker, setShowSubjectPicker] = useState(false);
  const [showTeacherPicker, setShowTeacherPicker] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Queries
  const { data: classes = [], isLoading: isLoadingClasses, error: errorClasses, refetch: refetchClasses } = useQuery<ClassItem[]>({
    queryKey: ['classes'],
    queryFn: async () => {
      // Query classes and join teacher and subject
      const { data, error } = await supabaseClient
        .from('classes')
        .select('*, teacher:users!classes_teacher_id_fkey(full_name), subject:subjects(name)')
        .order('name', { ascending: true });

      if (error) throw error;
      return data as ClassItem[];
    },
  });

  const { data: subjects = [], isLoading: isLoadingSubjects, error: errorSubjects, refetch: refetchSubjects } = useQuery<SubjectItem[]>({
    queryKey: ['subjects'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('subjects')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data as SubjectItem[];
    },
  });

  const { data: rooms = [], isLoading: isLoadingRooms, error: errorRooms, refetch: refetchRooms } = useQuery<RoomItem[]>({
    queryKey: ['rooms'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('rooms')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data as RoomItem[];
    },
  });

  const { data: activeTeachers = [] } = useQuery<TeacherItem[]>({
    queryKey: ['activeTeachers'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('users')
        .select('id, full_name, is_active')
        .eq('role', 'teacher')
        .eq('is_active', true)
        .order('full_name', { ascending: true });
      if (error) throw error;
      return data as TeacherItem[];
    },
  });

  // Mutate deactivation of a class
  const toggleClassMutation = useMutation({
    mutationFn: async ({ classId, isActive }: { classId: string; isActive: boolean }) => {
      const { error } = await supabaseClient
        .from('classes')
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq('id', classId);
      if (error) throw error;
    },
    onSuccess: () => {
      refetchClasses();
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['activeClasses'] });
      queryClient.invalidateQueries({ queryKey: ['timetable_slots'] });
      queryClient.invalidateQueries({ queryKey: ['student_timetable'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_classes'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_timetable'] });
    },
    onError: (err: any) => {
      Alert.alert('خطأ', err.message || 'تعذر تغيير حالة الصف.');
    },
  });

  // Delete Subject Mutation
  const deleteSubjectMutation = useMutation({
    mutationFn: async (subjectId: string) => {
      const { error } = await supabaseClient
        .from('subjects')
        .delete()
        .eq('id', subjectId);
      if (error) throw error;
    },
    onSuccess: () => {
      refetchSubjects();
      refetchClasses();
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      queryClient.invalidateQueries({ queryKey: ['classes'] });
    },
    onError: (err: any) => {
      if (err.code === '23503') {
        Alert.alert('تنبيه', 'لا يمكن حذف المادة لأنها مستخدمة في صفوف حالية!');
      } else {
        Alert.alert('خطأ', err.message || 'تعذر حذف المادة.');
      }
    },
  });

  // Delete Class Mutation
  const deleteClassMutation = useMutation({
    mutationFn: async (classId: string) => {
      // 1. Delete associated timetable slots first
      const { error: slotsError } = await supabaseClient
        .from('timetable_slots')
        .delete()
        .eq('class_id', classId);
      if (slotsError) throw slotsError;

      // 2. Delete the class itself
      const { error } = await supabaseClient
        .from('classes')
        .delete()
        .eq('id', classId);
      if (error) throw error;
    },
    onSuccess: () => {
      refetchClasses();
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['activeClasses'] });
      queryClient.invalidateQueries({ queryKey: ['timetable_slots'] });
      queryClient.invalidateQueries({ queryKey: ['student_timetable'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_classes'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_timetable'] });
      setIsClassSheetOpen(false);
      Alert.alert('نجاح', 'تم حذف الصف بنجاح.');
    },
    onError: (err: any) => {
      if (err.code === '23503') {
        Alert.alert('تنبيه', 'لا يمكن حذف هذا الصف لوجود اشتراكات نشطة أو سجلات مالية مرتبطة به! يرجى إزالة الطلاب والاشتراكات أولاً.');
      } else {
        Alert.alert('خطأ', err.message || 'تعذر حذف الصف.');
      }
    },
  });

  // Delete Room Mutation
  const deleteRoomMutation = useMutation({
    mutationFn: async (roomId: string) => {
      const { error } = await supabaseClient
        .from('rooms')
        .delete()
        .eq('id', roomId);
      if (error) throw error;
    },
    onSuccess: () => {
      refetchRooms();
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
    },
    onError: (err: any) => {
      if (err.code === '23503') {
        Alert.alert('تنبيه', 'تنبيه: لا يمكن حذف القاعة لأنها مستخدمة في جدول الحصص الفعال!');
      } else {
        Alert.alert('خطأ', err.message || 'تعذر حذف القاعة.');
      }
    },
  });

  // Handlers for Class CRUD
  const handleOpenCreateClass = () => {
    setEditingClass(null);
    setClassName('');
    setClassSubjectId(subjects.length > 0 ? subjects[0].id : null);
    setClassTeacherId(activeTeachers.length > 0 ? activeTeachers[0].id : null);
    setClassPrice('2500');
    setClassTeacherPay('1000');
    setClassIsActive(true);
    setClassColor('#3b82f6');
    setIsColorAuto(true);
    setFormError(null);
    setShowSubjectPicker(false);
    setShowTeacherPicker(false);
    setIsClassSheetOpen(true);
  };

  const handleOpenEditClass = (item: ClassItem) => {
    setEditingClass(item);
    setClassName(item.name);
    setClassSubjectId(item.subject_id);
    setClassTeacherId(item.teacher_id);
    setClassPrice(String(item.price_per_8_sessions));
    setClassTeacherPay(String(item.teacher_pay_per_student));
    setClassIsActive(item.is_active);
    setClassColor(item.color || '#3b82f6');
    setIsColorAuto(false);
    setFormError(null);
    setShowSubjectPicker(false);
    setShowTeacherPicker(false);
    setIsClassSheetOpen(true);
  };

  const handleSubmitClass = async () => {
    setFormError(null);
    if (!className.trim()) {
      setFormError('الرجاء إدخال اسم الصف.');
      return;
    }
    if (!classSubjectId) {
      setFormError('الرجاء اختيار مادة دراسية.');
      return;
    }
    if (!classTeacherId) {
      setFormError('الرجاء اختيار أستاذ.');
      return;
    }

    const price = parseInt(classPrice, 10);
    const teacherPay = parseInt(classTeacherPay, 10);

    if (isNaN(price) || price < 0) {
      setFormError('سعر الاشتراك يجب أن يكون رقماً موجباً.');
      return;
    }

    if (isNaN(teacherPay) || teacherPay < 0) {
      setFormError('مستحقات الأستاذ يجب أن تكون رقماً موجباً.');
      return;
    }

    if (teacherPay > price) {
      setFormError('مستحقات الأستاذ لا يمكن أن تفوق سعر الاشتراك!');
      return;
    }

    setSubmitting(true);
    try {
      if (editingClass) {
        // Update Class
        const { error } = await supabaseClient
          .from('classes')
          .update({
            name: className.trim(),
            subject_id: classSubjectId,
            teacher_id: classTeacherId,
            price_per_8_sessions: price,
            teacher_pay_per_student: teacherPay,
            is_active: classIsActive,
            color: classColor,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingClass.id);

        if (error) throw error;
        Alert.alert('نجاح', 'تم تعديل الصف بنجاح.');
      } else {
        // Create Class
        const { error } = await supabaseClient
          .from('classes')
          .insert({
            name: className.trim(),
            subject_id: classSubjectId,
            teacher_id: classTeacherId,
            price_per_8_sessions: price,
            teacher_pay_per_student: teacherPay,
            is_active: classIsActive,
            color: classColor,
          });

        if (error) throw error;
        Alert.alert('نجاح', 'تم إضافة الصف بنجاح.');
      }
      setIsClassSheetOpen(false);
      refetchClasses();
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['activeClasses'] });
      queryClient.invalidateQueries({ queryKey: ['timetable_slots'] });
      queryClient.invalidateQueries({ queryKey: ['student_timetable'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_classes'] });
      queryClient.invalidateQueries({ queryKey: ['teacher_timetable'] });
    } catch (err: any) {
      setFormError(err.message || 'فشل في حفظ بيانات الصف.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers for Subject CRUD
  const handleOpenCreateSubject = () => {
    setSubjectName('');
    setFormError(null);
    setIsSubjectSheetOpen(true);
  };

  const handleSubmitSubject = async () => {
    setFormError(null);
    if (!subjectName.trim()) {
      setFormError('الرجاء إدخال اسم المادة.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabaseClient
        .from('subjects')
        .insert({ name: subjectName.trim() });
      if (error) throw error;
      
      Alert.alert('نجاح', 'تم إضافة المادة الدراسية بنجاح.');
      setIsSubjectSheetOpen(false);
      refetchSubjects();
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
    } catch (err: any) {
      if (err.code === '23505') {
        setFormError('المادة مسجلة بالفعل في النظام.');
      } else {
        setFormError(err.message || 'فشل في إضافة المادة.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers for Room CRUD
  const handleOpenCreateRoom = () => {
    setRoomName('');
    setRoomCapacity('15');
    setFormError(null);
    setIsRoomSheetOpen(true);
  };

  const handleSubmitRoom = async () => {
    setFormError(null);
    if (!roomName.trim()) {
      setFormError('الرجاء إدخال اسم القاعة.');
      return;
    }

    const capacity = parseInt(roomCapacity, 10);
    if (isNaN(capacity) || capacity <= 0) {
      setFormError('الرجاء إدخال سعة استيعابية صالحة أكبر من 0.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabaseClient
        .from('rooms')
        .insert({ name: roomName.trim(), capacity });
      if (error) throw error;

      Alert.alert('نجاح', 'تم إضافة القاعة بنجاح.');
      setIsRoomSheetOpen(false);
      refetchRooms();
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
    } catch (err: any) {
      if (err.code === '23505') {
        setFormError('اسم القاعة مسجل بالفعل في النظام.');
      } else {
        setFormError(err.message || 'فشل في إضافة القاعة.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Filters search list
  const filteredClasses = classes.filter((c) => {
    const matchesSearch = 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subject?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.teacher?.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
      
    const matchesTeacher = !filterTeacherId || c.teacher_id === filterTeacherId;
    const matchesSubject = !filterSubjectId || c.subject_id === filterSubjectId;
    
    return matchesSearch && matchesTeacher && matchesSubject;
  });

  const filteredSubjects = subjects.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredRooms = rooms.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderClassItem = ({ item }: { item: ClassItem }) => (
    <GlassCard
      intensity="medium"
      className="mb-4 border border-slate-800/80"
      style={{ borderLeftWidth: 4, borderLeftColor: item.color || '#3b82f6' }}
    >
      <View className="flex-row items-center justify-between">
        {/* Toggle Switch */}
        <View className="flex-row items-center gap-3">
          <Switch
            value={item.is_active}
            onValueChange={(val) =>
              toggleClassMutation.mutate({ classId: item.id, isActive: val })
            }
            trackColor={{ false: '#334155', true: '#2563eb' }}
            thumbColor={item.is_active ? '#3b82f6' : '#94a3b8'}
          />
          <Pressable
            onPress={() => handleOpenEditClass(item)}
            className="p-2 rounded-lg bg-slate-800 border border-slate-700 active:opacity-75"
          >
            <Edit2 size={16} color="#d1d5db" />
          </Pressable>
        </View>

        {/* Info */}
        <View className="items-end flex-1 pl-4">
          <View className="flex-row items-center gap-2 mb-1 justify-end">
            <StatusBadge
              status={item.is_active ? 'success' : 'danger'}
              label={item.is_active ? 'نشط' : 'ملغي'}
            />
            <Text className="text-white font-cairoBold text-base text-right flex-1">
              {item.name}
            </Text>
          </View>
          <Text className="text-slate-400 font-cairo text-xs mb-1.5 text-right">
            {item.subject?.name || 'بدون مادة'} • الأستاذ: {item.teacher?.full_name || 'غير محدد'}
          </Text>
          <View className="flex-row gap-4 justify-end">
            <Text className="text-slate-300 font-cairoBold text-xs">
              سعر الاشتراك: {item.price_per_8_sessions} دج
            </Text>
          </View>
        </View>
      </View>
    </GlassCard>
  );

  const renderSubjectItem = ({ item }: { item: SubjectItem }) => (
    <GlassCard intensity="medium" className="mb-3 border border-slate-800/80">
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={() => {
            Alert.alert(
              'تأكيد الحذف',
              `هل أنت متأكد من رغبتك في حذف المادة "${item.name}"؟`,
              [
                { text: 'إلغاء', style: 'cancel' },
                { text: 'حذف', style: 'destructive', onPress: () => deleteSubjectMutation.mutate(item.id) },
              ]
            );
          }}
          className="p-2 rounded-lg bg-slate-900 border border-red-950 text-red-500 active:opacity-75"
        >
          <Trash2 size={16} color="#ef4444" />
        </Pressable>
        <Text className="text-white font-cairoBold text-base text-right pr-2">
          {item.name}
        </Text>
      </View>
    </GlassCard>
  );

  const renderRoomItem = ({ item }: { item: RoomItem }) => (
    <GlassCard intensity="medium" className="mb-3 border border-slate-800/80">
      <View className="flex-row items-center justify-end py-2">
        <View className="items-end pr-2">
          <Text className="text-white font-cairoBold text-base text-right">
            {item.name}
          </Text>
          <Text className="text-slate-400 font-cairo text-xs text-right mt-0.5">
            السعة الاستيعابية: {item.capacity} طالباً
          </Text>
        </View>
      </View>
    </GlassCard>
  );

  return (
    <View className="flex-1 bg-slate-950 px-6 pt-6">
      {/* SearchBar */}
      <SearchBar
        value={searchQuery}
        onChangeText={(text) => setSearchQuery(text)}
        placeholder={
          activeTab === 'classes'
            ? 'ابحث باسم الصف أو المادة أو الأستاذ...'
            : 'ابحث باسم المادة...'
        }
      />

      {/* Filters (Only for Classes tab) */}
      {activeTab === 'classes' && (
        <View className="flex-row gap-2 mt-3 z-30">
          {/* Subject Filter Button */}
          <Pressable
            onPress={() => setIsFilterSubjectSheetOpen(true)}
            className="flex-row items-center justify-between px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800/80 active:opacity-75 flex-1"
          >
            <ChevronDown size={14} color="#94a3b8" />
            <Text className="text-slate-300 font-cairoBold text-xs text-right pr-1" numberOfLines={1}>
              {filterSubjectId ? subjects.find((s) => s.id === filterSubjectId)?.name : 'كل المواد'}
            </Text>
          </Pressable>

          {/* Teacher Filter Button */}
          <Pressable
            onPress={() => setIsFilterTeacherSheetOpen(true)}
            className="flex-row items-center justify-between px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800/80 active:opacity-75 flex-1"
          >
            <ChevronDown size={14} color="#94a3b8" />
            <Text className="text-slate-300 font-cairoBold text-xs text-right pr-1" numberOfLines={1}>
              {filterTeacherId ? activeTeachers.find((t) => t.id === filterTeacherId)?.full_name : 'كل الأساتذة'}
            </Text>
          </Pressable>
        </View>
      )}

      {/* Tabs Segmented Control */}
      <View className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-1.5 mt-4 mb-6">
        <Pressable
          onPress={() => {
            setActiveTab('subjects');
            setSearchQuery('');
            setFilterTeacherId(null);
            setFilterSubjectId(null);
            setIsFilterTeacherSheetOpen(false);
            setIsFilterSubjectSheetOpen(false);
          }}
          className={`flex-1 py-2.5 rounded-lg justify-center items-center ${
            activeTab === 'subjects' ? 'bg-blue-600' : 'bg-transparent'
          }`}
        >
          <Text
            className={`font-cairoBold text-xs ${
              activeTab === 'subjects' ? 'text-white' : 'text-slate-400'
            }`}
          >
            المواد
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setActiveTab('classes');
            setSearchQuery('');
            setFilterTeacherId(null);
            setFilterSubjectId(null);
            setIsFilterTeacherSheetOpen(false);
            setIsFilterSubjectSheetOpen(false);
          }}
          className={`flex-1 py-2.5 rounded-lg justify-center items-center ${
            activeTab === 'classes' ? 'bg-blue-600' : 'bg-transparent'
          }`}
        >
          <Text
            className={`font-cairoBold text-xs ${
              activeTab === 'classes' ? 'text-white' : 'text-slate-400'
            }`}
          >
            الصفوف
          </Text>
        </Pressable>
      </View>

      {/* Loader / Content */}
      {activeTab === 'classes' && (
        isLoadingClasses ? (
          <View className="flex-1 gap-4">
            <LoadingSkeleton variant="text" width="100%" height={90} />
            <LoadingSkeleton variant="text" width="100%" height={90} />
          </View>
        ) : errorClasses ? (
          <ErrorBanner message="فشل تحميل قائمة الصفوف." onRetry={refetchClasses} className="my-auto" />
        ) : filteredClasses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={searchQuery ? 'لا توجد نتائج مطابقة' : 'لا توجد صفوف'}
            description={searchQuery ? 'جرب البحث بكلمات أخرى.' : 'ابدأ بإنشاء صفك الدراسي الأول بالضغط أدناه.'}
            actionLabel="إضافة صف جديد"
            onAction={handleOpenCreateClass}
          />
        ) : (
          <FlatList
            data={filteredClasses}
            keyExtractor={(item) => item.id}
            renderItem={renderClassItem}
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
          />
        )
      )}

      {activeTab === 'subjects' && (
        isLoadingSubjects ? (
          <View className="flex-1 gap-4">
            <LoadingSkeleton variant="text" width="100%" height={60} />
            <LoadingSkeleton variant="text" width="100%" height={60} />
          </View>
        ) : errorSubjects ? (
          <ErrorBanner message="فشل تحميل قائمة المواد." onRetry={refetchSubjects} className="my-auto" />
        ) : filteredSubjects.length === 0 ? (
          <EmptyState
            icon={Folder}
            title={searchQuery ? 'لا توجد نتائج مطابقة' : 'لا توجد مواد'}
            description={searchQuery ? 'جرب البحث بكلمات أخرى.' : 'لم تقم بإضافة أي مواد بعد.'}
            actionLabel="إضافة مادة جديدة"
            onAction={handleOpenCreateSubject}
          />
        ) : (
          <FlatList
            data={filteredSubjects}
            keyExtractor={(item) => item.id}
            renderItem={renderSubjectItem}
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
          />
        )
      )}

      {/* Floating Add Button */}
      <View className="absolute bottom-6 left-6 right-6">
        <Pressable
          onPress={
            activeTab === 'classes'
              ? handleOpenCreateClass
              : handleOpenCreateSubject
          }
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          className="w-full py-4 rounded-xl bg-blue-600 justify-center items-center flex-row gap-2 shadow-lg shadow-blue-500/20"
        >
          <Plus size={18} color="white" />
          <Text className="text-white font-cairoBold text-base">
            {activeTab === 'classes'
              ? 'إضافة صف جديد'
              : 'إضافة مادة جديدة'}
          </Text>
        </Pressable>
      </View>

      {/* Class Sheet */}
      <BottomSheet
        isOpen={isClassSheetOpen}
        onClose={() => setIsClassSheetOpen(false)}
        title={editingClass ? 'تعديل بيانات الصف' : 'إنشاء صف جديد'}
      >
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View>
              {formError && (
                <View className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-5">
                  <Text className="text-red-400 font-cairo text-sm text-right leading-5">{formError}</Text>
                </View>
              )}

              {/* Class Name */}
              <View className="mb-4">
                <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">اسم الصف</Text>
                <TextInput
                  placeholder="مثال: English group 3"
                  placeholderTextColor="#64748b"
                  value={className}
                  onChangeText={(val) => {
                    setClassName(val);
                    setFormError(null);
                    if (isColorAuto) {
                      setClassColor(getDeterministicColor(val));
                    }
                  }}
                  className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 text-white font-cairo text-right text-sm"
                />
              </View>

              {/* Subject Selector (Custom Accordion/Overlay list inside Sheet) */}
              <View className="mb-4">
                <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">المادة الدراسية</Text>
                <Pressable
                  onPress={() => setShowSubjectPicker(!showSubjectPicker)}
                  className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 flex-row justify-between items-center"
                >
                  <Text className="text-slate-500 font-cairo text-sm">▼</Text>
                  <Text className="text-white font-cairo text-sm">
                    {subjects.find((s) => s.id === classSubjectId)?.name || 'اختر المادة...'}
                  </Text>
                </Pressable>

                {showSubjectPicker && (
                  <View className="bg-slate-900 border border-slate-800 rounded-xl mt-2 max-h-40 overflow-hidden">
                    <ScrollView nestedScrollEnabled>
                      {subjects.map((sub) => (
                        <Pressable
                          key={sub.id}
                          onPress={() => {
                            setClassSubjectId(sub.id);
                            setShowSubjectPicker(false);
                            setFormError(null);
                          }}
                          className={`p-3 border-b border-slate-800/60 items-end ${
                            classSubjectId === sub.id ? 'bg-blue-600/10' : 'bg-transparent'
                          }`}
                        >
                          <Text className={`font-cairo text-sm ${classSubjectId === sub.id ? 'text-blue-400' : 'text-slate-200'}`}>
                            {sub.name}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Teacher Selector */}
              <View className="mb-4">
                <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">الأستاذ المشرف</Text>
                <Pressable
                  onPress={() => setShowTeacherPicker(!showTeacherPicker)}
                  className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 flex-row justify-between items-center"
                >
                  <Text className="text-slate-500 font-cairo text-sm">▼</Text>
                  <Text className="text-white font-cairo text-sm">
                    {activeTeachers.find((t) => t.id === classTeacherId)?.full_name || 'اختر الأستاذ...'}
                  </Text>
                </Pressable>

                {showTeacherPicker && (
                  <View className="bg-slate-900 border border-slate-800 rounded-xl mt-2 max-h-40 overflow-hidden">
                    <ScrollView nestedScrollEnabled>
                      {activeTeachers.map((teach) => (
                        <Pressable
                          key={teach.id}
                          onPress={() => {
                            setClassTeacherId(teach.id);
                            setShowTeacherPicker(false);
                            setFormError(null);
                          }}
                          className={`p-3 border-b border-slate-800/60 items-end ${
                            classTeacherId === teach.id ? 'bg-blue-600/10' : 'bg-transparent'
                          }`}
                        >
                          <Text className={`font-cairo text-sm ${classTeacherId === teach.id ? 'text-blue-400' : 'text-slate-200'}`}>
                            {teach.full_name}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Price per 8 sessions */}
              <View className="mb-4">
                <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">سعر الاشتراك (8 حصص) بالدينار</Text>
                <TextInput
                  placeholder="2500"
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                  value={classPrice}
                  onChangeText={(val) => { setClassPrice(val); setFormError(null); }}
                  className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 text-white font-cairo text-right text-sm"
                />
              </View>

              {/* Teacher pay per student */}
              <View className="mb-6">
                <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">مستحقات الأستاذ (لكل طالب) بالدينار</Text>
                <TextInput
                  placeholder="1000"
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                  value={classTeacherPay}
                  onChangeText={(val) => { setClassTeacherPay(val); setFormError(null); }}
                  className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 text-white font-cairo text-right text-sm"
                />
              </View>

              {/* Class Color Picker */}
              <View className="mb-6 border border-slate-800/80 rounded-xl p-3 bg-slate-900/30">
                <Text className="text-slate-400 font-cairo text-right text-xs mb-2">تخصيص لون الصف</Text>

                {/* Real-time Color Preview Card */}
                <View 
                  style={{ borderRightWidth: 4, borderRightColor: classColor }}
                  className="bg-slate-950/80 rounded-xl p-3 mb-4 flex-row justify-between items-center"
                >
                  <View className="flex-row items-center gap-2">
                    {isColorAuto && (
                      <View className="bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                        <Text className="text-blue-400 font-cairo text-[10px]">توليد تلقائي</Text>
                      </View>
                    )}
                    <Text className="text-slate-400 font-cairo text-xs">معاينة اللون</Text>
                  </View>
                  <Text style={{ color: classColor }} className="font-cairoBold text-base">
                    {className.trim() || 'اسم الصف الدراسي'}
                  </Text>
                </View>

                {/* Presets - Swipeable Row */}
                <Text className="text-slate-500 font-cairo text-right text-[11px] mb-2">الألوان المقترحة (اسحب أفقياً)</Text>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  contentContainerStyle={{ flexDirection: 'row-reverse', gap: 10, paddingLeft: 10 }}
                  className="mb-4"
                >
                  {PALETTE_COLORS.map((col) => {
                    const isSelected = classColor.toLowerCase() === col.toLowerCase();
                    return (
                      <Pressable
                        key={col}
                        onPress={() => {
                          setClassColor(col);
                          setIsColorAuto(false);
                          setFormError(null);
                        }}
                        style={{ backgroundColor: col }}
                        className={`w-9 h-9 rounded-full justify-center items-center ${
                          isSelected ? 'border-2 border-white scale-110 shadow-lg' : 'opacity-85'
                        }`}
                      >
                        {isSelected && <Check size={14} color="white" strokeWidth={3} />}
                      </Pressable>
                    );
                  })}
                </ScrollView>

                {/* Custom Options (Random & Hex input) */}
                <View className="flex-row gap-3 items-center">
                  {/* Randomize Button */}
                  <Pressable
                    onPress={() => {
                      const randomHue = Math.floor(Math.random() * 360);
                      const randomHex = hslToHex(randomHue, 80, 58);
                      setClassColor(randomHex);
                      setIsColorAuto(false);
                      setFormError(null);
                    }}
                    className="flex-1 py-3 px-2 rounded-xl bg-slate-900 border border-slate-800 flex-row gap-2 justify-center items-center active:opacity-75"
                  >
                    <Sparkles size={14} color="#a855f7" />
                    <Text className="text-slate-200 font-cairo text-xs">لون عشوائي</Text>
                  </Pressable>

                  {/* Hex TextInput */}
                  <View className="flex-1 flex-row items-center border border-slate-700/60 rounded-xl bg-slate-950 px-3 py-2">
                    <TextInput
                      placeholder="HEX"
                      placeholderTextColor="#475569"
                      value={classColor.startsWith('#') ? classColor.slice(1) : classColor}
                      onChangeText={(val) => {
                        let cleanHex = val.trim();
                        if (!cleanHex.startsWith('#')) {
                          cleanHex = '#' + cleanHex;
                        }
                        setClassColor(cleanHex);
                        setIsColorAuto(false);
                        setFormError(null);
                      }}
                      maxLength={7}
                      className="flex-1 text-white font-cairo text-left text-xs p-0"
                    />
                    <Text className="text-slate-500 font-cairo text-xs pr-1">#</Text>
                  </View>
                </View>
              </View>

              {/* Edit Mode Active Switch */}
              {editingClass && (
                <View className="flex-row items-center justify-between border-t border-slate-800/80 pt-4 mb-6">
                  <Switch
                    value={classIsActive}
                    onValueChange={setClassIsActive}
                    trackColor={{ false: '#334155', true: '#2563eb' }}
                    thumbColor={classIsActive ? '#3b82f6' : '#94a3b8'}
                  />
                  <Text className="text-white font-cairoBold text-sm">حالة الصف نشط</Text>
                </View>
              )}

              {/* Delete Button (Only in Edit mode) */}
              {editingClass && (
                <Pressable
                  onPress={() => {
                    Alert.alert(
                      'تأكيد الحذف',
                      `هل أنت متأكد من رغبتك في حذف صف "${editingClass.name}"؟ لا يمكن التراجع عن هذا الإجراء وسيتم مسح أوقات الحصص الخاصة به.`,
                      [
                        { text: 'إلغاء', style: 'cancel' },
                        {
                          text: 'حذف',
                          style: 'destructive',
                          onPress: () => deleteClassMutation.mutate(editingClass.id),
                        },
                      ]
                    );
                  }}
                  className="w-full py-3.5 rounded-xl bg-red-950/40 border border-red-900/60 justify-center items-center flex-row gap-2 mb-6 active:opacity-75"
                >
                  <Trash2 size={16} color="#f87171" />
                  <Text className="text-red-400 font-cairoBold text-sm">حذف هذا الصف</Text>
                </Pressable>
              )}

              {/* Actions */}
              <View className="flex-row gap-3 w-full">
                <Pressable
                  onPress={() => setIsClassSheetOpen(false)}
                  disabled={submitting}
                  className="flex-1 py-3.5 rounded-xl bg-slate-900 border border-slate-800 justify-center items-center"
                >
                  <Text className="text-slate-300 font-cairoBold text-sm">إلغاء</Text>
                </Pressable>
                <Pressable
                  onPress={handleSubmitClass}
                  disabled={submitting}
                  className="flex-1 py-3.5 rounded-xl bg-blue-600 justify-center items-center flex-row gap-2"
                >
                  {submitting && <ActivityIndicator size="small" color="white" />}
                  <Text className="text-white font-cairoBold text-sm">
                    {editingClass ? 'تعديل الصف' : 'تأكيد الصف'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </ScrollView>
      </BottomSheet>

      {/* Subject Sheet */}
      <BottomSheet
        isOpen={isSubjectSheetOpen}
        onClose={() => setIsSubjectSheetOpen(false)}
        title="إضافة مادة جديدة"
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View className="py-4">
            {formError && (
              <View className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-5">
                <Text className="text-red-400 font-cairo text-sm text-right leading-5">{formError}</Text>
              </View>
            )}

            <View className="mb-6">
              <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">اسم المادة</Text>
              <TextInput
                placeholder="مثال: English, French..."
                placeholderTextColor="#64748b"
                value={subjectName}
                onChangeText={(val) => { setSubjectName(val); setFormError(null); }}
                className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 text-white font-cairo text-right text-sm"
              />
            </View>

            <View className="flex-row gap-3 w-full">
              <Pressable
                onPress={() => setIsSubjectSheetOpen(false)}
                disabled={submitting}
                className="flex-1 py-3.5 rounded-xl bg-slate-900 border border-slate-800 justify-center items-center"
              >
                <Text className="text-slate-300 font-cairoBold text-sm">إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmitSubject}
                disabled={submitting}
                className="flex-1 py-3.5 rounded-xl bg-blue-600 justify-center items-center flex-row gap-2"
              >
                {submitting && <ActivityIndicator size="small" color="white" />}
                <Text className="text-white font-cairoBold text-sm">تأكيد المادة</Text>
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </BottomSheet>

      {/* Room Sheet */}
      <BottomSheet
        isOpen={isRoomSheetOpen}
        onClose={() => setIsRoomSheetOpen(false)}
        title="إضافة قاعة جديدة"
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View className="py-4">
            {formError && (
              <View className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-5">
                <Text className="text-red-400 font-cairo text-sm text-right leading-5">{formError}</Text>
              </View>
            )}

            <View className="mb-4">
              <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">اسم القاعة</Text>
              <TextInput
                placeholder="مثال: Salle 1 kids"
                placeholderTextColor="#64748b"
                value={roomName}
                onChangeText={(val) => { setRoomName(val); setFormError(null); }}
                className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 text-white font-cairo text-right text-sm"
              />
            </View>

            <View className="mb-6">
              <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">السعة الاستيعابية</Text>
              <TextInput
                placeholder="15"
                placeholderTextColor="#64748b"
                keyboardType="numeric"
                value={roomCapacity}
                onChangeText={(val) => { setRoomCapacity(val); setFormError(null); }}
                className="w-full border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 text-white font-cairo text-right text-sm"
              />
            </View>

            <View className="flex-row gap-3 w-full">
              <Pressable
                onPress={() => setIsRoomSheetOpen(false)}
                disabled={submitting}
                className="flex-1 py-3.5 rounded-xl bg-slate-900 border border-slate-800 justify-center items-center"
              >
                <Text className="text-slate-300 font-cairoBold text-sm">إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmitRoom}
                disabled={submitting}
                className="flex-1 py-3.5 rounded-xl bg-blue-600 justify-center items-center flex-row gap-2"
              >
                {submitting && <ActivityIndicator size="small" color="white" />}
                <Text className="text-white font-cairoBold text-sm">تأكيد القاعة</Text>
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </BottomSheet>

      {/* Subject Filter Sheet */}
      <BottomSheet
        isOpen={isFilterSubjectSheetOpen}
        onClose={() => setIsFilterSubjectSheetOpen(false)}
        title="اختر المادة الدراسية"
      >
        <View className="py-2 max-h-[350px]">
          <ScrollView showsVerticalScrollIndicator={true} nestedScrollEnabled={true}>
            <Pressable
              onPress={() => {
                setFilterSubjectId(null);
                setIsFilterSubjectSheetOpen(false);
              }}
              className={`p-4 border-b border-slate-800/60 items-end ${
                !filterSubjectId ? 'bg-blue-600/10' : 'bg-transparent'
              }`}
            >
              <Text className={`font-cairoBold text-sm ${!filterSubjectId ? 'text-blue-400' : 'text-slate-200'}`}>
                كل المواد
              </Text>
            </Pressable>
            {subjects.map((sub) => (
              <Pressable
                key={sub.id}
                onPress={() => {
                  setFilterSubjectId(sub.id);
                  setIsFilterSubjectSheetOpen(false);
                }}
                className={`p-4 border-b border-slate-800/60 items-end ${
                  filterSubjectId === sub.id ? 'bg-blue-600/10' : 'bg-transparent'
                }`}
              >
                <Text className={`font-cairo text-sm ${filterSubjectId === sub.id ? 'text-blue-400' : 'text-slate-200'}`}>
                  {sub.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </BottomSheet>

      {/* Teacher Filter Sheet */}
      <BottomSheet
        isOpen={isFilterTeacherSheetOpen}
        onClose={() => setIsFilterTeacherSheetOpen(false)}
        title="اختر الأستاذ"
      >
        <View className="py-2 max-h-[350px]">
          <ScrollView showsVerticalScrollIndicator={true} nestedScrollEnabled={true}>
            <Pressable
              onPress={() => {
                setFilterTeacherId(null);
                setIsFilterTeacherSheetOpen(false);
              }}
              className={`p-4 border-b border-slate-800/60 items-end ${
                !filterTeacherId ? 'bg-blue-600/10' : 'bg-transparent'
              }`}
            >
              <Text className={`font-cairoBold text-sm ${!filterTeacherId ? 'text-blue-400' : 'text-slate-200'}`}>
                كل الأساتذة
              </Text>
            </Pressable>
            {activeTeachers.map((teach) => (
              <Pressable
                key={teach.id}
                onPress={() => {
                  setFilterTeacherId(teach.id);
                  setIsFilterTeacherSheetOpen(false);
                }}
                className={`p-4 border-b border-slate-800/60 items-end ${
                  filterTeacherId === teach.id ? 'bg-blue-600/10' : 'bg-transparent'
                }`}
              >
                <Text className={`font-cairo text-sm ${filterTeacherId === teach.id ? 'text-blue-400' : 'text-slate-200'}`}>
                  {teach.full_name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </BottomSheet>
    </View>
  );
}
