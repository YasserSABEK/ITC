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
import { normalizeAlgerianPhone } from '../../src/lib/utils';
import { GlassCard } from '../../src/components/GlassCard';
import { StatusBadge } from '../../src/components/StatusBadge';
import { SearchBar } from '../../src/components/SearchBar';
import { BottomSheet } from '../../src/components/BottomSheet';
import { EmptyState } from '../../src/components/EmptyState';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { ErrorBanner } from '../../src/components/ErrorBanner';
import { Users, UserPlus, Edit2, Shield, Phone, Lock, User, Trash2 } from 'lucide-react-native';

interface UserItem {
  id: string;
  full_name: string;
  phone: string;
  role: 'superadmin' | 'secretary' | 'teacher' | 'student';
  is_active: boolean;
  created_at: string;
  subject_id?: string | null;
  subject?: { id: string; name: string } | null;
}

export default function TeachersScreen() {
  const queryClient = useQueryClient();
  
  // Tabs & Search state
  const [selectedRole, setSelectedRole] = useState<'teacher' | 'secretary'>('teacher');
  const [searchQuery, setSearchQuery] = useState('');

  // BottomSheet & Form state
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [teacherSubjectId, setTeacherSubjectId] = useState('');
  const [formRole, setFormRole] = useState<'teacher' | 'secretary'>('teacher');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingUser, setDeletingUser] = useState(false);

  // Fetch available subjects
  const { data: subjects = [] } = useQuery<any[]>({
    queryKey: ['subjects_list'],
    queryFn: async () => {
      const { data, error } = await supabaseClient
        .from('subjects')
        .select('id, name')
        .order('name', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Fetch users query
  const { data: users = [], isLoading, error, refetch } = useQuery<UserItem[]>({
    queryKey: ['users', selectedRole],
    queryFn: async () => {
      const { data, error: fetchError } = await supabaseClient
        .from('users')
        .select('*, subject:subjects(id, name)')
        .in('role', ['teacher', 'secretary'])
        .order('full_name', { ascending: true });

      if (fetchError) throw fetchError;
      return data as UserItem[];
    },
  });

  // Toggle active status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: string; isActive: boolean }) => {
      const { error: patchError } = await supabaseClient.rpc('set_user_active_status', {
        p_user_id: userId,
        p_is_active: isActive,
      });
      if (patchError) throw patchError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err: any) => {
      Alert.alert('خطأ', err.message || 'تعذر تعديل حالة الحساب.');
    },
  });

  // Filtered users list
  const filteredUsers = users.filter((u) => {
    const matchesRole = u.role === selectedRole;
    const matchesSearch =
      u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.phone.includes(searchQuery);
    return matchesRole && matchesSearch;
  });

  // Open Form for Create
  const handleOpenCreate = () => {
    setEditingUser(null);
    setFullName('');
    setPhone('');
    setPin('');
    setTeacherSubjectId('');
    setFormRole(selectedRole);
    setFormError(null);
    setIsSheetOpen(true);
  };

  // Open Form for Edit
  const handleOpenEdit = (user: UserItem) => {
    setEditingUser(user);
    setFullName(user.full_name);
    setPhone(user.phone);
    setPin(''); // PIN is kept empty unless explicitly changing
    setTeacherSubjectId(user.subject_id || '');
    setFormRole(user.role as 'teacher' | 'secretary');
    setFormError(null);
    setIsSheetOpen(true);
  };

  // Validate and submit Form
  const handleSubmit = async () => {
    setFormError(null);

    // 1. Basic validation
    if (!fullName.trim()) {
      setFormError('الرجاء إدخال الاسم الكامل.');
      return;
    }

    const normalized = normalizeAlgerianPhone(phone);
    if (!normalized) {
      setFormError('رقم الهاتف غير صحيح. يجب أن يبدأ بـ 0 ويتكون من 10 أرقام (مثال: 0555123456).');
      return;
    }

    if (formRole === 'teacher' && !teacherSubjectId) {
      setFormError('الرجاء اختيار المادة للأستاذ.');
      return;
    }

    if (!editingUser) {
      // Create validation
      if (!pin || pin.length !== 6 || !/^\d+$/.test(pin)) {
        setFormError('رمز الدخول يجب أن يتكون من 6 أرقام تماماً.');
        return;
      }
    } else {
      // Edit validation
      if (pin && (pin.length !== 6 || !/^\d+$/.test(pin))) {
        setFormError('رمز الدخول يجب أن يتكون من 6 أرقام تماماً أو اتركه فارغاً.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (editingUser) {
        // Edit User Flow
        const { error: updateError } = await supabaseClient.rpc('update_existing_user', {
          p_user_id: editingUser.id,
          p_full_name: fullName.trim(),
          p_phone: normalized,
          p_pin: pin || null,
        });

        if (updateError) throw updateError;

        // Save teacher subject
        const { error: subjectUpdateError } = await supabaseClient
          .from('users')
          .update({ subject_id: formRole === 'teacher' ? teacherSubjectId : null })
          .eq('id', editingUser.id);

        if (subjectUpdateError) throw subjectUpdateError;

        Alert.alert('نجاح', 'تم تعديل بيانات المستخدم بنجاح.');
      } else {
        // Create User Flow
        const { data: newUserId, error: createError } = await supabaseClient.rpc('create_new_user', {
          p_role: formRole,
          p_full_name: fullName.trim(),
          p_pin: pin,
          p_phone: normalized,
        });

        if (createError) throw createError;

        if (formRole === 'teacher' && newUserId) {
          const { error: subjectUpdateError } = await supabaseClient
            .from('users')
            .update({ subject_id: teacherSubjectId })
            .eq('id', newUserId);

          if (subjectUpdateError) throw subjectUpdateError;
        }

        Alert.alert('نجاح', 'تم إضافة المستخدم الجديد بنجاح.');
      }

      setIsSheetOpen(false);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    } catch (err: any) {
      console.error(err);
      if (err.code === '23505' || err.message?.includes('already exists')) {
        setFormError('رقم الهاتف هذا مسجل بالفعل لمستخدم آخر.');
      } else {
        setFormError(err.message || 'حدث خطأ غير متوقع أثناء حفظ البيانات.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Delete User (Teacher or Secretary)
  const handleDeleteUser = async () => {
    if (!editingUser) return;

    const roleName = editingUser.role === 'teacher' ? 'الأستاذ' : 'السكرتير';

    Alert.alert(
      'حذف الحساب',
      `هل أنت متأكد من حذف حساب ${roleName} "${editingUser.full_name}" نهائياً؟`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'نعم، احذف',
          style: 'destructive',
          onPress: async () => {
            setDeletingUser(true);
            try {
              const { error } = await supabaseClient.rpc('delete_existing_user', {
                p_user_id: editingUser.id,
              });

              if (error) throw error;

              Alert.alert('نجاح', 'تم حذف الحساب بنجاح.');
              setIsSheetOpen(false);
              queryClient.invalidateQueries({ queryKey: ['users'] });
            } catch (err: any) {
              console.error(err);
              Alert.alert('خطأ', err.message || 'تعذر حذف الحساب.');
            } finally {
              setDeletingUser(false);
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: UserItem }) => (
    <GlassCard intensity="medium" className="mb-4 border border-slate-800/80">
      <View className="flex-row items-center justify-between">
        {/* Toggle Switch */}
        <View className="flex-row items-center gap-3">
          <Switch
            value={item.is_active}
            onValueChange={(val) =>
              toggleStatusMutation.mutate({ userId: item.id, isActive: val })
            }
            trackColor={{ false: '#334155', true: '#2563eb' }}
            thumbColor={item.is_active ? '#3b82f6' : '#94a3b8'}
          />
          <Pressable
            onPress={() => handleOpenEdit(item)}
            className="p-2 rounded-lg bg-slate-800 border border-slate-700 active:opacity-75"
          >
            <Edit2 size={16} color="#d1d5db" />
          </Pressable>
        </View>

        {/* User Info (Right aligned in Arabic) */}
        <View className="items-end flex-1 pl-4">
          <View className="flex-row items-center gap-2 mb-1 justify-end">
            <StatusBadge
              status={item.is_active ? 'success' : 'danger'}
              label={item.is_active ? 'نشط' : 'غير نشط'}
            />
            <Text className="text-white font-cairoBold text-base text-right flex-1">
              {item.full_name}
            </Text>
          </View>
          <Text className="text-slate-400 font-cairo text-sm text-right">
            {item.phone}
          </Text>
          {item.role === 'teacher' && item.subject && (
            <Text className="text-blue-400 font-cairoBold text-xs text-right mt-1">
              المادة: {item.subject.name}
            </Text>
          )}
        </View>
      </View>
    </GlassCard>
  );

  return (
    <View className="flex-1 bg-slate-950 px-6 pt-6">
      {/* Search and Role Filter */}
      <SearchBar
        value={searchQuery}
        onChangeText={(text) => setSearchQuery(text)}
        placeholder="ابحث بالاسم أو رقم الهاتف..."
      />

      {/* Role Tabs */}
      <View className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-1.5 mt-4 mb-6">
        <Pressable
          onPress={() => setSelectedRole('secretary')}
          className={`flex-1 py-2.5 rounded-lg justify-center items-center ${
            selectedRole === 'secretary' ? 'bg-blue-600' : 'bg-transparent'
          }`}
        >
          <Text
            className={`font-cairoBold text-sm ${
              selectedRole === 'secretary' ? 'text-white' : 'text-slate-400'
            }`}
          >
            السكرتارية
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSelectedRole('teacher')}
          className={`flex-1 py-2.5 rounded-lg justify-center items-center ${
            selectedRole === 'teacher' ? 'bg-blue-600' : 'bg-transparent'
          }`}
        >
          <Text
            className={`font-cairoBold text-sm ${
              selectedRole === 'teacher' ? 'text-white' : 'text-slate-400'
            }`}
          >
            الأساتذة
          </Text>
        </Pressable>
      </View>

      {/* Main List Area */}
      {isLoading ? (
        <View className="flex-1 gap-4">
          <LoadingSkeleton variant="text" width="100%" height={80} />
          <LoadingSkeleton variant="text" width="100%" height={80} />
          <LoadingSkeleton variant="text" width="100%" height={80} />
        </View>
      ) : error ? (
        <ErrorBanner
          message="حدث خطأ أثناء تحميل قائمة المستخدمين."
          onRetry={refetch}
          className="my-auto"
        />
      ) : filteredUsers.length === 0 ? (
        <View className="flex-1">
          <EmptyState
            icon={Users}
            title={searchQuery ? 'لا توجد نتائج مطابقة' : 'القائمة فارغة'}
            description={
              searchQuery
                ? 'لم نعثر على أي مستخدم يطابق شروط البحث.'
                : selectedRole === 'teacher'
                ? 'لا يوجد أساتذة مسجلين حالياً.'
                : 'لا يوجد موظفو سكرتارية مسجلين حالياً.'
            }
            actionLabel="إضافة مستخدم جديد"
            onAction={handleOpenCreate}
          />
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Add Floating Button */}
      <View className="absolute bottom-6 left-6 right-6">
        <Pressable
          onPress={handleOpenCreate}
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          className="w-full py-4 rounded-xl bg-blue-600 justify-center items-center flex-row gap-2 shadow-lg shadow-blue-500/20"
        >
          <UserPlus size={18} color="white" />
          <Text className="text-white font-cairoBold text-base">
            {selectedRole === 'teacher' ? 'إضافة أستاذ جديد' : 'إضافة سكرتير جديد'}
          </Text>
        </Pressable>
      </View>

      {/* Add / Edit BottomSheet */}
      <BottomSheet
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        title={editingUser ? 'تعديل بيانات الحساب' : 'إنشاء حساب جديد'}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View className="py-4">
            {formError && (
              <View className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-5 flex-row items-center justify-end gap-2">
                <Text className="text-red-400 font-cairo text-sm text-right flex-1 leading-5">
                  {formError}
                </Text>
              </View>
            )}

            {/* Role selection inside form (only when creating) */}
            {!editingUser && (
              <View className="mb-4">
                <Text className="text-slate-400 font-cairo text-right text-xs mb-2">نوع الحساب</Text>
                <View className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-1 justify-end">
                  <Pressable
                    onPress={() => setFormRole('secretary')}
                    className={`px-6 py-2 rounded-lg ${
                      formRole === 'secretary' ? 'bg-blue-600' : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`font-cairoBold text-xs ${
                        formRole === 'secretary' ? 'text-white' : 'text-slate-400'
                      }`}
                    >
                      سكرتير
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setFormRole('teacher')}
                    className={`px-6 py-2 rounded-lg ${
                      formRole === 'teacher' ? 'bg-blue-600' : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`font-cairoBold text-xs ${
                        formRole === 'teacher' ? 'text-white' : 'text-slate-400'
                      }`}
                    >
                      أستاذ
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Name Input */}
            <View className="mb-4">
              <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">الاسم الكامل</Text>
              <View className="flex-row items-center border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3">
                <TextInput
                  placeholder="مثال: محمد أحمد"
                  placeholderTextColor="#64748b"
                  value={fullName}
                  onChangeText={(val) => {
                    setFullName(val);
                    setFormError(null);
                  }}
                  className="flex-1 text-white font-cairo text-right text-sm p-0"
                />
                <User size={16} color="#64748b" className="ml-2" />
              </View>
            </View>

            {/* Phone Input */}
            <View className="mb-4">
              <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">رقم الهاتف</Text>
              <View className="flex-row items-center border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3">
                <TextInput
                  placeholder="05 / 06 / 07 XXXXXXXX"
                  placeholderTextColor="#64748b"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={(val) => {
                    setPhone(val);
                    setFormError(null);
                  }}
                  className="flex-1 text-white font-cairo text-left text-sm p-0"
                />
                <Phone size={16} color="#64748b" className="ml-2" />
              </View>
            </View>

            {/* Subject Selector (only for Teacher) */}
            {formRole === 'teacher' && (
              <View className="mb-4 items-end">
                <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">المادة التي يدرسها</Text>
                <View className="w-full border border-slate-700/60 rounded-xl bg-slate-950 overflow-hidden">
                  <ScrollView style={{ maxHeight: 120 }} nestedScrollEnabled>
                    {subjects.map((sub) => (
                      <Pressable
                        key={sub.id}
                        onPress={() => {
                          setTeacherSubjectId(sub.id);
                          setFormError(null);
                        }}
                        className={`p-3 border-b border-slate-900 items-end flex-row justify-between ${
                          teacherSubjectId === sub.id ? 'bg-blue-950/30' : ''
                        }`}
                      >
                        {teacherSubjectId === sub.id && (
                          <View className="w-2 h-2 rounded-full bg-blue-500 mr-2" />
                        )}
                        <Text className="text-white font-cairo text-xs text-right flex-1">
                          {sub.name}
                        </Text>
                      </Pressable>
                    ))}
                    {subjects.length === 0 && (
                      <View className="p-4 items-center w-full">
                        <Text className="text-slate-500 font-cairo text-xs">لا توجد مواد متوفرة</Text>
                      </View>
                    )}
                  </ScrollView>
                </View>
              </View>
            )}

            {/* PIN Code Input */}
            <View className="mb-6">
              <Text className="text-slate-400 font-cairo text-right text-xs mb-1.5">
                رمز الدخول (6 أرقام)
              </Text>
              <View className="flex-row items-center border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3">
                <TextInput
                  placeholder={
                    editingUser ? 'اتركه فارغاً للاحتفاظ بالرمز الحالي' : 'أدخل 6 أرقام'
                  }
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                  secureTextEntry
                  maxLength={6}
                  value={pin}
                  onChangeText={(val) => {
                    setPin(val);
                    setFormError(null);
                  }}
                  className="flex-1 text-white font-cairo text-right text-sm p-0"
                />
                <Lock size={16} color="#64748b" className="ml-2" />
              </View>
            </View>

            {/* Delete Account (only when editing) */}
            {editingUser && (
              <Pressable
                onPress={handleDeleteUser}
                disabled={deletingUser || submitting}
                className="w-full mb-6 py-3 px-4 bg-rose-600/10 border border-rose-500/30 rounded-xl flex-row justify-between items-center active:opacity-75"
              >
                {deletingUser ? (
                  <ActivityIndicator size="small" color="#f43f5e" />
                ) : (
                  <Trash2 size={18} color="#f43f5e" />
                )}
                <Text className="text-rose-400 font-cairoBold text-sm">حذف الحساب نهائياً</Text>
              </Pressable>
            )}

            {/* Actions */}
            <View className="flex-row gap-3 w-full">
              <Pressable
                onPress={() => setIsSheetOpen(false)}
                disabled={submitting}
                className="flex-1 py-3.5 rounded-xl bg-slate-900 border border-slate-800 justify-center items-center"
              >
                <Text className="text-slate-300 font-cairoBold text-sm">إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmit}
                disabled={submitting}
                className="flex-1 py-3.5 rounded-xl bg-blue-600 justify-center items-center flex-row gap-2"
              >
                {submitting && <ActivityIndicator size="small" color="white" />}
                <Text className="text-white font-cairoBold text-sm">
                  {editingUser ? 'تعديل الحساب' : 'تأكيد الإنشاء'}
                </Text>
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </BottomSheet>
    </View>
  );
}
