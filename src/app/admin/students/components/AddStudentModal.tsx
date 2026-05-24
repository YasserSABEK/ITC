'use client'

import { useState } from 'react'
import { createStudent } from '@/app/actions/students'
import { Plus, X, Loader2, UserPlus, BookOpen } from 'lucide-react'

type ClassInfo = { id: string; level_group: string; subject: string; teacher_name: string; }

export default function AddStudentModal({ classes = [] }: { classes?: ClassInfo[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError('')
    const { error } = await createStudent(formData)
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
        تسجيل طالب جديد
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200" dir="rtl">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-2 text-foreground font-bold">
                <UserPlus size={20} className="text-primary"/>
                تسجيل طالب جديد
              </div>
              <button 
                onClick={() => setIsOpen(false)} 
                className="p-2 text-muted hover:bg-gray-200 rounded-full transition-colors"
                type="button"
              >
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
                <label className="text-sm font-semibold text-foreground">اسم الطالب الكامل</label>
                <input 
                  type="text" 
                  name="fullName"
                  required
                  placeholder="مثال: محمد الأمين" 
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground">رقم هاتف الولي (للدخول)</label>
                <input 
                  type="tel" 
                  name="phone"
                  required
                  placeholder="0777777777" 
                  dir="ltr"
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-right"
                />
              </div>

              <div className="space-y-1 flex flex-col">
                <label className="text-sm font-semibold text-foreground">الرقم السري</label>
                <input 
                  type="text" 
                  name="password"
                  defaultValue="123456" 
                  dir="ltr"
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-right"
                />
                <span className="text-xs text-muted mt-1">الرقم الافتراضي 123456</span>
              </div>

              {classes && classes.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <BookOpen size={16} className="text-primary" />
                    تسجيل في فوج (اختياري)
                  </label>
                  <select
                    name="classId"
                    className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all appearance-none cursor-pointer"
                    defaultValue=""
                  >
                    <option value="" disabled>-- اختر فوجاً --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.subject} - {c.level_group} (أستاذ: {c.teacher_name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button 
                type="submit" 
                disabled={loading}
                className="w-full h-12 mt-2 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70"
              >
                {loading ? <Loader2 size={20} className="animate-spin" /> : 'تسجيل الطالب'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
