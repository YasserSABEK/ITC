'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Users, CheckCircle, XCircle, Loader2, ChevronLeft, BookOpen, Clock, AlertTriangle } from "lucide-react"

type ClassInfo = {
  id: string;
  subject: string;
  level_group: string;
  student_count: number;
}

type AttendanceLogItem = {
  id: string;
  session_number: number;
  date: string;
  is_present: boolean;
}

type StudentRow = {
  student_id: string;
  full_name: string;
  phone: string;
  subscription_id: string | null;
  sessions_remaining: number | null;
  subscription_status: string | null;
  attendance_logs: AttendanceLogItem[];
  todayStatus: 'present' | 'absent' | null;
  todayLogId?: string | null;
}

export default function TeacherAttendancePage() {
  const supabase = createClient()
  
  const [teacherId, setTeacherId] = useState<string | null>(null)
  const [classes, setClasses] = useState<ClassInfo[]>([])
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null)
  const [students, setStudents] = useState<StudentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [markingId, setMarkingId] = useState<string | null>(null)

  // 5-Second Undo Toast State
  const [showUndoToast, setShowUndoToast] = useState(false)
  const [undoSeconds, setUndoSeconds] = useState(5)
  const [undoTarget, setUndoTarget] = useState<{
    logId: string;
    studentId: string;
    studentName: string;
    previousStatus: 'present' | 'absent' | null;
    previousSessions: number | null;
  } | null>(null)

  const undoIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const undoTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch teacher's auth session on mount
  useEffect(() => {
    async function getTeacherSession() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setTeacherId(user.id)
        loadClasses(user.id)
      } else {
        setLoading(false)
      }
    }
    getTeacherSession()

    return () => {
      if (undoIntervalRef.current) clearInterval(undoIntervalRef.current)
      if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current)
    }
  }, [])

  async function loadClasses(tId: string) {
    setLoading(true)
    // Filter classes strictly by teacher_id from auth session
    const { data, error } = await supabase
      .from('classes')
      .select('id, name')
      .eq('teacher_id', tId)
      .order('name')

    if (error) {
      console.error("Error loading teacher classes:", error.message)
      setLoading(false)
      return
    }

    if (data) {
      // Count enrolled students per class using student_classes
      const classesWithCounts: ClassInfo[] = []
      for (const cls of data) {
        const { count } = await supabase
          .from('student_classes')
          .select('*', { count: 'exact', head: true })
          .eq('class_id', cls.id)
        
        classesWithCounts.push({
          id: cls.id,
          subject: cls.name || '',
          level_group: '',
          student_count: count || 0
        })
      }
      setClasses(classesWithCounts)
    }
    setLoading(false)
  }

  const getAlgerianToday = () => {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' })
  }

  async function openClass(cls: ClassInfo) {
    setSelectedClass(cls)
    setLoadingStudents(true)
    
    // Fetch class roster using secure RPC
    const { data: roster, error } = await supabase.rpc('get_class_roster', {
      p_class_id: cls.id
    })

    if (error) {
      console.error("Error loading roster:", error.message)
      setLoadingStudents(false)
      return
    }

    const todayDate = getAlgerianToday()
    const rows: StudentRow[] = (roster || []).map((row: any) => {
      // Parse today's attendance log from attendance_logs array if exists
      const logs: AttendanceLogItem[] = Array.isArray(row.attendance_logs) ? row.attendance_logs : []
      const todayLog = logs.find(log => log.date === todayDate)
      
      return {
        student_id: row.student_id,
        full_name: row.student_name,
        phone: row.student_phone,
        subscription_id: row.subscription_id,
        sessions_remaining: row.sessions_remaining,
        subscription_status: row.subscription_status,
        attendance_logs: logs,
        todayStatus: todayLog ? (todayLog.is_present ? 'present' : 'absent') : null,
        todayLogId: todayLog?.id || null
      }
    })

    setStudents(rows)
    setLoadingStudents(false)
  }

  async function markStudent(studentId: string, status: 'present' | 'absent') {
    if (!selectedClass || !teacherId) return
    
    // Cancel any active toast immediately
    triggerUndoTimeout()
    
    setMarkingId(studentId)
    const isPresent = status === 'present'
    const todayDate = getAlgerianToday()

    // Call secure mark_student_attendance RPC
    const { data: logId, error } = await supabase.rpc('mark_student_attendance', {
      p_student_id: studentId,
      p_class_id: selectedClass.id,
      p_is_present: isPresent,
      p_marked_by: teacherId,
      p_date: todayDate
    })

    if (error) {
      if (error.message.includes('attendance_already_recorded')) {
        alert('لقد تم تسجيل حضور هذا الطالب اليوم بالفعل.')
      } else {
        alert('خطأ: ' + error.message)
      }
      setMarkingId(null)
      return
    }

    const studentObj = students.find(s => s.student_id === studentId)
    const oldSessions = studentObj?.sessions_remaining ?? null

    // Update state immediately
    setStudents(prev => prev.map(s => {
      if (s.student_id === studentId) {
        return {
          ...s,
          todayStatus: status,
          todayLogId: logId,
          sessions_remaining: s.sessions_remaining !== null ? Math.max(0, s.sessions_remaining - 1) : null
        }
      }
      return s
    }))
    
    setMarkingId(null)

    // Trigger the 5-second Undo Toast
    if (logId) {
      setUndoTarget({
        logId,
        studentId,
        studentName: studentObj?.full_name || 'طالب',
        previousStatus: null,
        previousSessions: oldSessions
      })
      setUndoSeconds(5)
      setShowUndoToast(true)

      if (undoIntervalRef.current) clearInterval(undoIntervalRef.current)
      if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current)

      undoIntervalRef.current = setInterval(() => {
        setUndoSeconds(prev => {
          if (prev <= 1) {
            clearInterval(undoIntervalRef.current!)
            setShowUndoToast(false)
            setUndoTarget(null)
            return 0
          }
          return prev - 1
        })
      }, 1000)

      undoTimeoutRef.current = setTimeout(() => {
        setShowUndoToast(false)
        setUndoTarget(null)
      }, 5000)
    }
  }

  // Force close/apply pending undo
  function triggerUndoTimeout() {
    if (undoIntervalRef.current) clearInterval(undoIntervalRef.current)
    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current)
    setShowUndoToast(false)
    setUndoTarget(null)
  }

  async function handleUndoClick() {
    if (!undoTarget || !teacherId) return
    
    const { logId, studentId, studentName, previousSessions } = undoTarget
    
    // Clear toast intervals
    if (undoIntervalRef.current) clearInterval(undoIntervalRef.current)
    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current)
    setShowUndoToast(false)
    setMarkingId(studentId)

    // Call secure undo_student_attendance RPC
    const { error } = await supabase.rpc('undo_student_attendance', {
      p_log_id: logId,
      p_teacher_id: teacherId
    })

    if (error) {
      alert('خطأ أثناء التراجع: ' + error.message)
      setMarkingId(null)
      return
    }

    // Restore state
    setStudents(prev => prev.map(s => {
      if (s.student_id === studentId) {
        return {
          ...s,
          todayStatus: null,
          todayLogId: null,
          sessions_remaining: previousSessions
        }
      }
      return s
    }))

    setMarkingId(null)
    setUndoTarget(null)
  }

  async function undoMark(studentId: string, logId: string) {
    if (!teacherId || !logId) return
    setMarkingId(studentId)

    const { error } = await supabase.rpc('undo_student_attendance', {
      p_log_id: logId,
      p_teacher_id: teacherId
    })

    if (error) {
      alert('خطأ: ' + error.message)
      setMarkingId(null)
      return
    }

    setStudents(prev => prev.map(s => {
      if (s.student_id === studentId) {
        return {
          ...s,
          todayStatus: null,
          todayLogId: null,
          sessions_remaining: s.sessions_remaining !== null ? s.sessions_remaining + 1 : null
        }
      }
      return s
    }))
    setMarkingId(null)
  }

  // Class list view
  if (!selectedClass) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 max-w-3xl mx-auto" dir="rtl">
        <header className="flex flex-col gap-1 mt-2">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <BookOpen className="text-success" size={24} />
            ورقة الحضور اليومية
          </h1>
          <p className="text-muted text-xs sm:text-sm border-r-2 border-success pr-3 mt-1">
            إختر فوج لتسجيل حضور الطلاب اليوم.
          </p>
        </header>

        {loading ? (
          <div className="flex items-center justify-center p-12 text-muted">
            <Loader2 className="animate-spin ml-2" size={24} />
            <span>جاري التحميل...</span>
          </div>
        ) : classes.length === 0 ? (
          <div className="bg-white border border-gray-100 rounded-3xl p-8 text-center text-muted shadow-sm">
            <Users size={48} className="mx-auto mb-3 opacity-30 text-success" />
            <p className="font-semibold text-foreground">لا توجد أفواج مسندة إليك حالياً</p>
            <p className="text-xs text-muted mt-1">يرجى مراجعة إدارة المدرسة لإسناد الأفواج.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {classes.map((cls) => (
              <button
                key={cls.id}
                onClick={() => openClass(cls)}
                className="bg-white border border-gray-100 p-4 rounded-2xl flex items-center justify-between hover:border-success/30 hover:shadow-sm transition-all active:scale-[0.98] text-right shadow-sm cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-success/10 flex items-center justify-center text-success font-black text-lg">
                    {cls.subject?.charAt(0)}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-foreground">{cls.subject}</span>
                    <span className="text-xs text-muted font-semibold mt-0.5">
                      {cls.level_group ? `${cls.level_group} • ` : ''}{cls.student_count} طالب مسجل
                    </span>
                  </div>
                </div>
                <ChevronLeft size={20} className="text-muted" />
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // Student attendance sheet view
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 max-w-3xl mx-auto relative" dir="rtl">
      {/* Back + Class Name */}
      <header className="flex items-center gap-3 mt-2">
        <button
          onClick={() => { setSelectedClass(null); setStudents([]) }}
          className="p-2.5 hover:bg-gray-100 rounded-xl text-muted transition-colors cursor-pointer"
        >
          <ChevronLeft size={22} className="rotate-180" />
        </button>
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-foreground">
            {selectedClass.subject}{selectedClass.level_group ? ` - ${selectedClass.level_group}` : ''}
          </h1>
          <p className="text-xs text-muted font-medium mt-0.5 flex items-center gap-1">
            <Clock size={12} className="text-success" />
            {new Date().toLocaleDateString('ar-DZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </header>

      {loadingStudents ? (
        <div className="flex items-center justify-center p-12 text-muted">
          <Loader2 className="animate-spin ml-2" size={24} />
          <span>جاري تحميل قائمة الطلاب...</span>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-3xl p-8 text-center text-muted shadow-sm">
          <Users size={48} className="mx-auto mb-3 opacity-30 text-success" />
          <p className="font-semibold text-foreground">لا يوجد طلاب مسجلين في هذا الفوج</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {students.map((student) => {
            // Compute 3-color payment state border
            let statusBorderColor = "border-gray-100"
            let sessionsBadge = null
            
            if (student.sessions_remaining === null || student.sessions_remaining === 0) {
              statusBorderColor = "border-r-4 border-r-red-500 border-l border-y border-gray-100 bg-red-50/10"
              sessionsBadge = (
                <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded font-black flex items-center gap-0.5">
                  <AlertTriangle size={10} />
                  انتهى الإشتراك
                </span>
              )
            } else if (student.sessions_remaining === 1) {
              statusBorderColor = "border-r-4 border-r-amber-500 border-l border-y border-gray-100 bg-amber-50/10"
              sessionsBadge = (
                <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded font-black">
                  الحصة الأخيرة
                </span>
              )
            } else {
              statusBorderColor = "border-r-4 border-r-green-500 border-l border-y border-gray-100 bg-white"
            }

            return (
              <div
                key={student.student_id}
                className={`bg-white rounded-2xl p-4 flex items-center justify-between transition-all shadow-sm ${statusBorderColor}`}
              >
                <div className="flex items-center gap-3 w-max">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                    student.sessions_remaining === 0 ? 'bg-red-100 text-red-600' : 'bg-success/10 text-success'
                  }`}>
                    {student.full_name?.charAt(0)}
                  </div>
                  <div className="flex flex-col text-right">
                    <div className="flex items-center gap-2">
                       <span className="font-bold text-foreground text-sm">{student.full_name}</span>
                       {sessionsBadge}
                    </div>
                    <span className="text-xs text-muted mt-0.5">
                      {student.sessions_remaining !== null 
                        ? `${student.sessions_remaining} حصص متبقية` 
                        : 'لا يوجد اشتراك نشط'
                      }
                    </span>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                  {markingId === student.student_id ? (
                    <Loader2 className="animate-spin text-muted" size={22} />
                  ) : student.todayStatus ? (
                    // Already marked
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => undoMark(student.student_id, student.todayLogId || '')}
                        className="text-xs text-muted font-bold underline hover:text-foreground transition-colors cursor-pointer"
                      >
                        تراجع
                      </button>
                      <span className={`text-xs font-black px-3 py-1.5 rounded-xl ${
                        student.todayStatus === 'present' 
                          ? 'bg-success/10 text-success' 
                          : 'bg-danger/10 text-danger'
                      }`}>
                        {student.todayStatus === 'present' ? 'حاضر ✓' : 'غائب ✗'}
                      </span>
                    </div>
                  ) : (
                    // Not yet marked — show tick and cross buttons
                    <>
                      <button
                        onClick={() => markStudent(student.student_id, 'present')}
                        className="w-11 h-11 rounded-xl bg-success/10 hover:bg-success/20 text-success flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                        title="حاضر"
                      >
                        <CheckCircle size={22} />
                      </button>
                      <button
                        onClick={() => markStudent(student.student_id, 'absent')}
                        className="w-11 h-11 rounded-xl bg-danger/10 hover:bg-danger/20 text-danger flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                        title="غائب"
                      >
                        <XCircle size={22} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* 5-Second Glassmorphic Floating Undo Toast */}
      {showUndoToast && undoTarget && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white backdrop-blur-md px-4 py-3 rounded-2xl flex items-center gap-4 shadow-2xl z-[100] border border-slate-700/50 animate-bounce w-[90%] max-w-sm" dir="rtl">
          <div className="w-6 h-6 rounded-full border-2 border-success border-t-transparent animate-spin flex-shrink-0" />
          <div className="flex-1 text-sm font-semibold">
            سُجّل حضور <span className="text-success font-black">{undoTarget.studentName}</span> ({undoSeconds}ث)
          </div>
          <button
            onClick={handleUndoClick}
            className="bg-success text-white px-3 py-1.5 rounded-xl text-xs font-black hover:bg-success/90 transition-colors shadow-sm cursor-pointer"
          >
            تراجع ؟
          </button>
        </div>
      )}
    </div>
  )
}
