'use client'

import { useState } from 'react'
import { createTeacher } from '@/app/actions/teachers'
import { Plus, X, Loader2, UserCheck } from 'lucide-react'

export default function AddTeacherModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError('')
    const { error } = await createTeacher(formData)
    setLoading(false)
    if (error) {
      setError(error)
    } else {
      setIsOpen(false)
    }
  }

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="bg-primary text-white px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all shadow-sm active:scale-95"
      >
        <Plus size={20} />
        إضافة أستاذ جديد
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200" dir="rtl">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-2 text-foreground font-bold">
                <UserCheck size={20} className="text-primary"/>
                تسجيل أستاذ جديد
              </div>
              <button onClick={() => setIsOpen(false)} className="p-2 text-muted hover:bg-gray-200 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <form action={handleSubmit} className="p-5 flex flex-col gap-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium border border-red-100">
                  {error}
                </div>
              )}
              
              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground">الاسم الكامل</label>
                <input 
                  type="text" 
                  name="fullName"
                  required
                  placeholder="مثال: أستاذ أحمد" 
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground">رقم الهاتف (للدخول)</label>
                <input 
                  type="tel" 
                  name="phone"
                  required
                  placeholder="0555555555" 
                  dir="ltr"
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-right"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground">كلمة المرور الافتراضية</label>
                <input 
                  type="text" 
                  name="password"
                  defaultValue="123456" 
                  dir="ltr"
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-right"
                />
                <p className="text-xs text-muted mt-1">123456 هو الرمز الافتراضي ويمكن تغييره لاحقاً</p>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full h-12 mt-2 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70"
              >
                {loading ? <Loader2 size={20} className="animate-spin" /> : 'حفظ وتسجيل'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
