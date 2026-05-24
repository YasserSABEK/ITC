import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  Linking,
  ActivityIndicator,
  Keyboard,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { normalizeAlgerianPhone, phoneToEmail } from '../src/lib/utils';
import { PinKeypad } from '../src/components/PinKeypad';
import { ArrowRight, Phone, Lock, AlertCircle, MessageSquare } from 'lucide-react-native';
import { supabase } from '../src/lib/supabase';

export default function LoginScreen() {
  const router = useRouter();
  
  // State variables
  const [step, setStep] = useState<'phone' | 'pin'>('phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [logoTaps, setLogoTaps] = useState(0);

  // Constants
  const SECRETARY_WHATSAPP = '213555000000'; // Default secretary contact

  // Handle Logo Tap Easter Egg
  const handleLogoTap = () => {
    const newTaps = logoTaps + 1;
    if (newTaps >= 5) {
      setLogoTaps(0);
      router.push('/styleguide');
    } else {
      setLogoTaps(newTaps);
    }
  };

  // Step 1: Validate phone and transition to PIN
  const handlePhoneSubmit = () => {
    setError(null);
    const normalized = normalizeAlgerianPhone(phoneInput);
    if (!normalized) {
      setError('رقم الهاتف غير صحيح. يرجى إدخال رقم جزائري صالح (مثال: 0555123456)');
      return;
    }
    setStep('pin');
  };

  // Step 2: Handle Pin keypad input
  const handleKeyPress = (num: string) => {
    setError(null);
    if (pin.length < 6) {
      const nextPin = pin + num;
      setPin(nextPin);
      
      // Auto-submit once 6 digits are typed
      if (nextPin.length === 6) {
        handleLogin(nextPin);
      }
    }
  };

  const handleClear = () => {
    setPin('');
    setError(null);
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
    }
    setError(null);
  };

  // Submit Login
  const handleLogin = async (finalPin: string) => {
    setLoading(true);
    setError(null);
    
    const normalized = normalizeAlgerianPhone(phoneInput);
    if (!normalized) {
      setError('رقم الهاتف غير صحيح.');
      setLoading(false);
      return;
    }

    const email = phoneToEmail(normalized);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password: finalPin,
      });

      if (authError) {
        const errMsg = authError.message.toLowerCase();
        if (errMsg.includes('invalid login credentials') || errMsg.includes('invalid grant')) {
          setError('رمز الدخول غير صحيح. يرجى المحاولة مجدداً.');
        } else if (errMsg.includes('rate limit') || errMsg.includes('too many requests')) {
          setError('محاولات كثيرة خاطئة. تم قفل الحساب مؤقتاً.');
        } else if (errMsg.includes('network') || errMsg.includes('fetch')) {
          setError('لا يمكن الاتصال بالخادم. يرجى التحقق من شبكة الإنترنت.');
        } else {
          setError('رمز الدخول غير صحيح. يرجى المحاولة مجدداً.');
        }
        setPin('');
      } else if (data.session) {
        const userRole = data.session.user?.app_metadata?.role || data.session.user?.user_metadata?.role;
        if (userRole === 'superadmin') {
          router.replace('/(superadmin)/classes');
        } else if (userRole === 'secretary') {
          router.replace('/(secretary)/students');
        } else if (userRole === 'teacher') {
          router.replace('/(teacher)/myclasses');
        } else if (userRole === 'student') {
          router.replace('/(student)/timetable');
        } else {
          setError('هذا الحساب لا يملك صلاحيات دخول صالحة للوحة التحكم.');
        }
      }
    } catch (err: any) {
      console.error('Auth request exception:', err);
      setError('لا يمكن الاتصال بالخادم. يرجى التحقق من شبكة الإنترنت.');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  // WhatsApp Helper
  const handleForgotPin = async () => {
    const rawNumber = phoneInput || 'رقم هاتف غير محدد';
    const message = `مرحباً، لقد نسيت رمز الدخول الخاص بي لهاتف: ${rawNumber}`;
    const url = `https://wa.me/${SECRETARY_WHATSAPP}?text=${encodeURIComponent(message)}`;
    
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      setError('تعذر فتح تطبيق واتساب. يرجى مراسلة الإدارة يدوياً.');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
      className="bg-slate-950"
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}
          className="px-6 py-12"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Spacer / Logo Area */}
          <View className="items-center mt-8">
            <Pressable onPress={handleLogoTap}>
              <Image
                source={require('../assets/icon.png')}
                className="w-24 h-24 rounded-3xl"
                resizeMode="contain"
              />
            </Pressable>
            <Text className="text-2xl font-cairoBold text-white mt-4 text-center">
              مركز التدريب المكثف
            </Text>
            <Text className="text-slate-400 font-cairo text-sm mt-1 text-center">
              ITC School Management
            </Text>
          </View>

          {/* Dynamic Card Container */}
          <View className="my-auto w-full max-w-sm mx-auto">
            {error && (
              <View className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-5 flex-row items-center justify-end gap-2">
                <Text className="text-red-400 font-cairo text-sm text-right flex-1 leading-5">
                  {error}
                </Text>
                <AlertCircle size={18} color="#f87171" />
              </View>
            )}

            {step === 'phone' ? (
              /* Phone Number Input Screen */
              <View className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 shadow-2xl">
                <Text className="text-lg font-cairoBold text-white text-right mb-4">
                  تسجيل الدخول
                </Text>
                <Text className="text-slate-400 font-cairo text-sm text-right mb-6 leading-5">
                  يرجى إدخال رقم هاتفك المحمول المسجل لتلقي أو إدخال رمز الدخول الخاص بك.
                </Text>

                <View className="relative w-full flex-row items-center border border-slate-700/60 rounded-xl bg-slate-950 px-4 py-3 mb-6">
                  <TextInput
                    placeholder="05 / 06 / 07 XXXXXXXX"
                    placeholderTextColor="#64748b"
                    keyboardType="phone-pad"
                    value={phoneInput}
                    onChangeText={(val) => {
                      setPhoneInput(val);
                      setError(null);
                    }}
                    className="flex-1 text-white font-cairo text-left text-base p-0"
                  />
                  <Phone size={18} color="#64748b" className="ml-3" />
                </View>

                <Pressable
                  onPress={handlePhoneSubmit}
                  style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
                  className="w-full py-4 rounded-xl bg-blue-600 flex-row justify-center items-center gap-2"
                >
                  <ArrowRight size={18} color="white" />
                  <Text className="text-white font-cairoBold text-base">متابعة</Text>
                </Pressable>
              </View>
            ) : (
              /* PIN Input Screen */
              <View className="items-center">
                <Text className="text-lg font-cairoBold text-white text-center mb-2">
                  أدخل رمز الدخول
                </Text>
                <Text className="text-slate-400 font-cairo text-sm text-center mb-6">
                  تم إرسال رمز الدخول لهاتف: {phoneInput}
                </Text>

                {/* Masked Dot Indicators */}
                <View className="flex-row gap-4 mb-8 justify-center">
                  {[0, 1, 2, 3, 4, 5].map((index) => {
                    const hasChar = pin.length > index;
                    return (
                      <View
                        key={index}
                        className={`w-4 h-4 rounded-full border ${
                          hasChar
                            ? 'bg-blue-500 border-blue-500'
                            : 'bg-transparent border-slate-600'
                        }`}
                        style={hasChar ? {
                          shadowColor: '#3b82f6',
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.5,
                          shadowRadius: 4,
                          elevation: 3,
                        } : undefined}
                      />
                    );
                  })}
                </View>

                {loading ? (
                  <View className="h-[280px] justify-center items-center">
                    <ActivityIndicator size="large" color="#3b82f6" />
                    <Text className="text-slate-400 font-cairo text-sm mt-4">
                      جاري التحقق من الرمز...
                    </Text>
                  </View>
                ) : (
                  <>
                    <PinKeypad
                      onKeyPress={handleKeyPress}
                      onClear={handleClear}
                      onDelete={handleDelete}
                    />

                    {/* Forgot PIN Helper Link */}
                    <Pressable
                      onPress={handleForgotPin}
                      style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
                      className="flex-row items-center gap-2 mt-8 py-2 px-4 bg-slate-900/40 rounded-full border border-slate-800"
                    >
                      <Text className="text-slate-300 font-cairo text-xs">
                        نسيت رمز الدخول؟ تواصل مع الإدارة
                      </Text>
                      <MessageSquare size={14} color="#d1d5db" />
                    </Pressable>
                    
                    {/* Back to Phone button */}
                    <Pressable
                      onPress={() => {
                        setStep('phone');
                        setPin('');
                      }}
                      className="mt-4"
                    >
                      <Text className="text-blue-500 font-cairo text-sm">تغيير رقم الهاتف</Text>
                    </Pressable>
                  </>
                )}
              </View>
            )}
          </View>

          {/* Footer info */}
          <View className="items-center mt-6">
            <Text className="text-slate-600 font-cairo text-xs text-center">
              © 2026 مركز التدريب المكثف. جميع الحقوق محفوظة.
            </Text>
          </View>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}
