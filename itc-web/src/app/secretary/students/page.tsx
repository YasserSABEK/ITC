'use client'

import { useState, useEffect } from 'react'
import { fetchStudentsDirectory } from '@/app/actions/students'
import { Search, UserPlus, Phone, BookOpen, User, RefreshCw, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/client'

type StudentSubscription = {
  id: string
  sessions_remaining: number
  status: string
  class_name: string
  teacher_name: string
}

type StudentDirectoryItem = {
  id: string
  fullName: string
  phone: string
  createdAt: string
  subscriptions: StudentSubscription[]
}

export default function SecretaryStudentsPage() {
  const [students, setStudents] = useState<StudentDirectoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  async function loadStudents() {
    setLoading(true)
    try {
      const data = await fetchStudentsDirectory()
      setStudents(data)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadStudents()

    const supabase = createClient()
    const subChannel = supabase
      .channel('secretary-students-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_subscriptions'
        },
        () => {
          loadStudents()
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance_logs'
        },
        () => {
          loadStudents()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(subChannel)
    }
  }, [])

  const filteredStudents = students.filter(s =>
    s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.phone.includes(searchQuery)
  )

  const getStatusBadge = (sessions: number) => {
    if (sessions > 1) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
          <CheckCircle size={12} />
          {sessions} حصص متبقية
        </span>
      )
    } else if (sessions === 1) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 animate-pulse">
          <AlertTriangle size={12} />
          حصة واحدة متبقية!
        </span>
      )
    } else {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
          <AlertCircle size={12} />
          موقف (0 حصص)
        </span>
      )
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6 pb-24" dir="rtl">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
        <div className="flex flex-col gap-1 text-right">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <User className="text-secondary" />
            إدارة الطلاب والاشتراكات
          </h1>
          <p className="text-muted text-sm border-r-2 border-secondary pr-3 mt-1">
            عرض وتصفية الطلاب ومراقبة الحصص المتبقية والتجديد السريع.
          </p>
        </div>

        <Link
          href="/secretary/payments"
          className="bg-secondary hover:bg-indigo-600 text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-secondary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto text-sm"
        >
          <UserPlus size={20} />
          <span>تسجيل طالب جديد</span>
        </Link>
      </header>

      {/* Roster & Search */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm flex flex-col overflow-hidden">
        
        {/* Toolbar */}
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row gap-3 justify-between items-center">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الطالب أو رقم الهاتف..."
              className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary text-sm transition-all text-right"
            />
          </div>

          <button
            onClick={loadStudents}
            className="flex items-center gap-2 bg-white border border-gray-200 text-foreground px-4 py-2.5 rounded-xl hover:bg-gray-50 font-medium text-sm transition-all active:scale-95 w-full sm:w-auto justify-center"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            <span>تحديث</span>
          </button>
        </div>

        {/* Directory List */}
        <div className="flex flex-col divide-y divide-gray-100">
          {loading ? (
            <div className="p-12 flex flex-col items-center justify-center text-muted gap-2">
              <RefreshCw className="animate-spin text-secondary" size={24} />
              <span className="text-sm">جاري تحميل قائمة الطلاب...</span>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-12 text-center text-muted">
              <User size={48} className="mx-auto mb-3 opacity-30" />
              <p className="font-semibold">لا يوجد طلاب متطابقين مع البحث</p>
              <p className="text-sm mt-1">تأكد من كتابة الاسم بشكل صحيح أو سجل طالباً جديداً.</p>
            </div>
          ) : (
            filteredStudents.map((student) => (
              <div key={student.id} className="p-4 sm:p-5 hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 text-right">
                
                {/* Profile & Info */}
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center font-black text-lg flex-shrink-0">
                    {student.fullName.charAt(0)}
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-foreground text-base sm:text-lg">
                      {student.fullName}
                    </span>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted font-medium">
                      <span className="flex items-center gap-1">
                        <Phone size={12} />
                        <span dir="ltr">{student.phone}</span>
                      </span>
                      <span>•</span>
                      <span>سجل في {new Date(student.createdAt).toLocaleDateString('ar-DZ')}</span>
                    </div>
                  </div>
                </div>

                {/* Subscriptions and Quick Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full md:w-auto">
                  {/* Subscription Blocks */}
                  <div className="flex flex-col gap-2 flex-grow sm:flex-grow-0">
                    {student.subscriptions.length === 0 ? (
                      <span className="text-xs text-amber-600 bg-amber-50 border border-amber-100 px-3 py-1 rounded-lg font-bold inline-flex items-center gap-1 self-start md:self-end">
                        <AlertCircle size={12} />
                        غير مسجل في أي فوج بعد
                      </span>
                    ) : (
                      student.subscriptions.map((sub) => (
                        <div key={sub.id} className="flex items-center justify-between gap-4 p-2 bg-slate-50 border border-slate-100 rounded-xl">
                          <div className="flex items-center gap-2 pl-3">
                            <BookOpen size={14} className="text-secondary" />
                            <span className="text-xs font-bold text-slate-700">{sub.class_name}</span>
                          </div>
                          {getStatusBadge(sub.sessions_remaining)}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 md:justify-end">
                    <Link
                      href={`/secretary/payments?studentId=${student.id}`}
                      className="flex-grow sm:flex-none flex items-center justify-center gap-2 bg-success hover:bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-xl shadow-md shadow-success/10 text-xs transition-all active:scale-95"
                    >
                      <RefreshCw size={14} />
                      <span>تجديد / دفع</span>
                    </Link>
                  </div>
                </div>

              </div>
            ))
          )}
        </div>

      </div>
    </div>
  )
}
