'use client';

import { User, Lock, ArrowLeft, Loader2 } from "lucide-react";
import { useActionState } from 'react';
import { loginAction } from '@/app/actions/auth';

export default function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, null);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state?.error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-semibold border border-red-100 flex items-center justify-center">
          {state.error}
        </div>
      )}
      
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-foreground px-1">رقم الهاتف أو المستخدم</label>
        <div className="relative">
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-muted">
            <User size={18} />
          </div>
          <input 
            type="text" 
            name="phone"
            placeholder="أدخل رقمك هنا..."
            className="w-full h-12 bg-gray-50/50 border border-gray-200 rounded-xl pr-10 pl-4 text-foreground placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
            dir="rtl"
            required
            disabled={isPending}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-foreground px-1">الرمز السري (PIN)</label>
        <div className="relative">
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-muted">
            <Lock size={18} />
          </div>
          <input 
            type="password" 
            name="pin"
            placeholder="••••••••"
            className="w-full h-12 bg-gray-50/50 border border-gray-200 rounded-xl pr-10 pl-4 tracking-widest text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200 text-left cursor-text"
            dir="ltr"
            required
            disabled={isPending}
          />
        </div>
      </div>
      
      {/* Action Button */}
      <button 
        type="submit" 
        disabled={isPending}
        className="mt-3 w-full h-12 bg-primary text-white font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer hover:bg-primary/90 hover:shadow-md transition-all duration-200 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
      >
        {isPending ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <>
            <span>تسجيل الدخول</span>
            <ArrowLeft size={18} />
          </>
        )}
      </button>
    </form>
  )
}
