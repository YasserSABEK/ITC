'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { CheckCircle2, AlertCircle, CalendarClock, Users, Loader2, Highlighter, Banknote } from "lucide-react"
import Link from "next/link"

type DashboardStats = {
  todayAttendance: number;
  pendingPayouts: number;
  totalStudents: number;
  todayInflow: number;
}

type RecentAttendance = {
  id: string;
  date: string;
  status: string;
  student_name: string;
  class_name: string;
  time: string;
}

export default function AdminDashboardPage() {
  const supabase = createClient()
  const [stats, setStats] = useState<DashboardStats>({ todayAttendance: 0, pendingPayouts: 0, totalStudents: 0, todayInflow: 0 })
  const [recentLogs, setRecentLogs] = useState<RecentAttendance[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboard()
  }, [])

  async function loadDashboard() {
    setLoading(true)
    const today = new Date().toISOString().split('T')[0]

    // Today's attendance count
    const { count: todayCount } = await supabase
      .from('attendance_logs')
      .select('*', { count: 'exact', head: true })
      .eq('date', today)

    // Pending payouts (not yet highlighted)
    const { count: pendingCount } = await supabase
      .from('teacher_payouts')
      .select('*', { count: 'exact', head: true })
      .eq('is_paid_by_mother', false)

    // Total students
    const { count: studentCount } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student')

    // Today's inflow
    const { data: todaySubs } = await supabase
      .from('student_subscriptions')
      .select('amount_paid')
      .gte('created_at', `${today}T00:00:00.000Z`)

    const todayInflow = todaySubs?.reduce((sum, s) => sum + Number(s.amount_paid), 0) || 0

    setStats({
      todayAttendance: todayCount || 0,
      pendingPayouts: pendingCount || 0,
      totalStudents: studentCount || 0,
      todayInflow: todayInflow
    })

    // Recent attendance logs
    const { data: logs } = await supabase
      .from('attendance_logs')
      .select('id, date, status, created_at, student_id, class_id')
      .order('created_at', { ascending: false })
      .limit(20)

    const enriched: RecentAttendance[] = []
    if (logs) {
      for (const log of logs) {
        const { data: student } = await supabase.from('users').select('full_name').eq('id', log.student_id).single()
        const { data: cls } = await supabase.from('classes').select('subject, level_group').eq('id', log.class_id).single()
        enriched.push({
          id: log.id,
          date: log.date,
          status: log.status,
          student_name: student?.full_name || 'مجهول',
          class_name: cls ? `${cls.subject} - ${cls.level_group}` : 'غير محدد',
          time: new Date(log.created_at).toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })
        })
      }
    }
    setRecentLogs(enriched)
    setLoading(false)
  }

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 pb-24">
      {/* Header */}
      <header className="flex flex-col gap-1 mt-2">
        <h1 className="text-2xl font-bold text-foreground">لوحة التحكم</h1>
        <p className="text-muted text-sm border-r-2 border-primary pr-3 mt-1">
          نظرة عامة على المدرسة، الحضور، والمستحقات.
        </p>
      </header>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted">حضور اليوم</span>
            <CalendarClock size={18} className="text-muted" />
          </div>
          <span className="text-3xl font-bold text-foreground">
            {loading ? '...' : stats.todayAttendance}
          </span>
        </div>
        
        <div className="glass-card p-5 flex flex-col gap-2 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-danger">مستحقات معلقة</span>
            <AlertCircle size={18} className="text-danger" />
          </div>
          <span className="text-3xl font-bold text-foreground">
            {loading ? '...' : stats.pendingPayouts}
          </span>
          {stats.pendingPayouts > 0 && (
            <div className="absolute right-0 bottom-0 top-0 left-0 bg-red-500/5 animate-pulse rounded-2xl" />
          )}
        </div>

        <div className="glass-card p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted">طلاب مسجلين</span>
            <Users size={18} className="text-muted" />
          </div>
          <span className="text-3xl font-bold text-foreground">
            {loading ? '...' : stats.totalStudents}
          </span>
        </div>

        <div className="glass-card p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-success">مداخيل اليوم</span>
            <Banknote size={18} className="text-success" />
          </div>
          <span className="text-2xl font-bold text-success" dir="ltr">
            {loading ? '...' : `${stats.todayInflow.toLocaleString()} DA`}
          </span>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/admin/teacher-payouts" className="glass-card p-4 flex items-center gap-3 hover:border-secondary/30 transition-all active:scale-[0.98]">
          <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center text-secondary">
            <Highlighter size={20} />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-foreground text-sm">الماركور الأصفر</span>
            <span className="text-xs text-muted">{stats.pendingPayouts} معلقة</span>
          </div>
        </Link>
        <Link href="/secretary/payments" className="glass-card p-4 flex items-center gap-3 hover:border-success/30 transition-all active:scale-[0.98]">
          <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center text-success">
            <Banknote size={20} />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-foreground text-sm">سجل المدفوعات</span>
            <span className="text-xs text-muted">الكاسة</span>
          </div>
        </Link>
      </div>

      {/* Recent Attendance Logs */}
      <div className="flex flex-col gap-4">
        <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
          <CheckCircle2 size={20} className="text-primary"/>
          آخر سجلات الحضور
        </h2>
        
        {loading ? (
          <div className="flex items-center justify-center p-12 text-muted">
            <Loader2 className="animate-spin ml-2" size={24} />
            <span>جاري التحميل...</span>
          </div>
        ) : recentLogs.length === 0 ? (
          <div className="glass-card p-8 text-center text-muted">
            <CalendarClock size={40} className="mx-auto mb-3 opacity-30" />
            <p className="font-semibold">لا توجد سجلات حضور بعد</p>
            <p className="text-sm mt-1">سيظهر هنا كل ما يسجله الأساتذة</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {recentLogs.map((log) => (
              <div 
                key={log.id} 
                className={`glass-card p-4 flex items-center justify-between border-r-4 ${
                  log.status === 'present' ? 'border-r-success' : 'border-r-danger'
                }`}
              >
                <div className="flex flex-col gap-1">
                  <span className="font-bold text-foreground text-sm">{log.student_name}</span>
                  <span className="text-xs text-muted">{log.class_name}</span>
                  <span className="text-[10px] text-muted">{log.date} • {log.time}</span>
                </div>
                <span className={`text-sm font-bold px-3 py-1.5 rounded-lg ${
                  log.status === 'present'
                    ? 'bg-success/10 text-success'
                    : 'bg-danger/10 text-danger'
                }`}>
                  {log.status === 'present' ? 'حاضر ✓' : 'غائب ✗'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
