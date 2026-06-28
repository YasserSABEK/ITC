'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { PinKeypad } from '@/components/auth/PinKeypad';
import { normalizePhoneToEmail, isValidAlgerianPhone } from '@/lib/auth-utils';
import { Loader2, ArrowRight, ShieldCheck, Phone, Lock } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<1 | 2>(1); // 1: Phone, 2: PIN
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset errors when swapping steps
  useEffect(() => {
    setError(null);
  }, [step]);

  // Auto-submit when PIN reaches 6 digits
  useEffect(() => {
    if (pin.length === 6) {
      handleAuth();
    }
  }, [pin]);

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidAlgerianPhone(phone)) {
      setError('يرجى إدخال رقم هاتف جزائري صحيح يبدأ بـ 05 أو 06 أو 07 ويتكون من 10 أرقام.');
      return;
    }
    setStep(2);
  };

  const handleKeyPress = (num: string) => {
    if (pin.length < 6) {
      setPin((prev) => prev + num);
    }
  };

  const handleClear = () => {
    setPin('');
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handleAuth = async () => {
    setLoading(true);
    setError(null);

    try {
      const email = normalizePhoneToEmail(phone);
      
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email,
        password: pin,
      });

      if (authError) {
        throw new Error('رمز PIN أو رقم الهاتف غير صحيح!');
      }

      const user = data.user;
      if (!user) {
        throw new Error('فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.');
      }

      // Query real role from public.users table
      const { data: dbUser, error: dbError } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .single();

      if (dbError || !dbUser) {
        throw new Error('لم يتم العثور على حساب نشط أو صلاحيات مطابقة.');
      }

      const role = dbUser.role;

      // Route based on role
      if (role === 'superadmin' || role === 'admin') {
        router.push('/admin');
      } else if (role === 'secretary') {
        router.push('/secretary');
      } else if (role === 'teacher') {
        router.push('/teacher');
      } else {
        router.push('/student');
      }
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء الاتصال بالخادم.');
      setPin(''); // Reset PIN for re-entry
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020617] px-4 py-12 relative overflow-hidden select-none">
      {/* Background neon glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-blue-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-yellow-500/5 blur-[120px] pointer-events-none" />

      <GlassCard className="w-full max-w-md p-8 md:p-10 border-slate-800/80 shadow-2xl relative z-10" intensity="high">
        {/* Logo / Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4 shadow-lg shadow-amber-500/5">
            <ShieldCheck className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-100 tracking-wide text-center">
            مجمع ITC التعليمي
          </h1>
          <p className="text-slate-400 text-sm mt-2 text-center">
            نظام إدارة المدارس PWA الذكي
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm text-center leading-relaxed font-bold animate-pulse">
            {error}
          </div>
        )}

        {step === 1 ? (
          /* Step 1: Phone Number Input */
          <form onSubmit={handlePhoneSubmit} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="phone" className="text-slate-200 text-sm font-bold flex items-center gap-2">
                <Phone className="w-4 h-4 text-amber-500" />
                رقم الهاتف المحمول
              </label>
              <div className="relative">
                <input
                  id="phone"
                  type="text"
                  inputMode="tel"
                  placeholder="0555123456"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-950/70 border border-slate-800 rounded-xl text-slate-100 text-xl font-bold text-center tracking-widest placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-all duration-200"
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-bold text-lg rounded-xl flex items-center justify-center gap-2 transition-all duration-150 shadow-lg shadow-blue-600/20"
            >
              متابعة
              <ArrowRight className="w-5 h-5 rotate-180" />
            </button>
          </form>
        ) : (
          /* Step 2: Visual PIN Keypad Input */
          <div className="space-y-6">
            <div className="flex justify-between items-center mb-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-slate-400 hover:text-slate-200 text-sm flex items-center gap-1 transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
                تغيير رقم الهاتف
              </button>
              <div className="text-slate-300 text-sm font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-500" />
                أدخل رمز PIN
              </div>
            </div>

            {/* Secure PIN Indicator Circles */}
            <div className="flex justify-center gap-4 py-4" style={{ direction: 'ltr' }}>
              {Array.from({ length: 6 }).map((_, i) => {
                const filled = pin.length > i;
                return (
                  <div
                    key={i}
                    className={`w-4 h-4 rounded-full border transition-all duration-150 ${
                      filled
                        ? 'bg-amber-500 border-amber-400 shadow-md shadow-amber-500/50 scale-110'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  />
                );
              })}
            </div>

            {/* Visual Numeric Keypad */}
            <div className="pt-2">
              <PinKeypad
                onKeyPress={handleKeyPress}
                onClear={handleClear}
                onDelete={handleDelete}
                disabled={loading}
              />
            </div>
          </div>
        )}
      </GlassCard>

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center flex-col gap-3">
          <Loader2 className="w-12 h-12 text-amber-500 animate-spin" />
          <span className="text-slate-200 font-bold text-lg">جاري التحقق من الهوية...</span>
        </div>
      )}
    </div>
  );
}
