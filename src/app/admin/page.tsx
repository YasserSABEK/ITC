import { CheckCircle2, AlertCircle, CalendarClock, User, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";
import TogglePaidButton from "./components/TogglePaidButton";

export const revalidate = 0; // Ensures fresh data load each request

export default async function AdminDashboardPage() {
  // Fetch recent attendance records linking students, teachers, and classes
  const { data: fullRecords, error } = await supabase
    .from('attendance')
    .select(`
      id,
      session_number,
      date,
      is_present,
      teacher_paid_status,
      users!attendance_student_id_fkey ( full_name ),
      classes ( 
        name, 
        users!classes_teacher_id_fkey ( full_name ) 
      )
    `)
    .order('date', { ascending: false })
    .limit(50);

  // Fallback mock data visually showing the yellow highlight mechanism
  const dummyData = [
    {
      id: "mock1",
      date: "2024-03-24",
      session_number: 1,
      is_present: true,
      teacher_paid_status: true,
      student_name: "الطالب محمد",
      class_name: "A1 English",
      teacher_name: "أستاذ أحمد"
    },
    {
      id: "mock2",
      date: "2024-03-24",
      session_number: 2,
      is_present: true,
      teacher_paid_status: false,
      student_name: "ليلى أحمد",
      class_name: "A1 English",
      teacher_name: "أستاذ أحمد"
    }
  ];

  const hasData = fullRecords && fullRecords.length > 0 && !error;
  
  // Map query to flat presentation structure
  const displayRecords = hasData ? fullRecords.map((r: any) => ({
    id: r.id,
    date: r.date,
    session_number: r.session_number,
    is_present: r.is_present,
    teacher_paid_status: r.teacher_paid_status,
    student_name: r.users?.full_name || "مجهول",
    class_name: r.classes?.name || "بدون فوج",
    teacher_name: r.classes?.users?.full_name || "غير محدد"
  })) : dummyData;

  const totalSessions = displayRecords.length;
  const unpaidTeacherSessions = displayRecords.filter(r => r.is_present && !r.teacher_paid_status).length;

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 pb-24">
      {/* Header */}
      <header className="flex flex-col gap-1 mt-2">
        <h1 className="text-2xl font-bold text-foreground">الورقة الشاملة (الحضور والدفع)</h1>
        <p className="text-muted text-sm border-r-2 border-primary pr-3 mt-1">
          نظرة عامة على جميع الأساتذة، الأفواج، وحالة الدفع (الماركور الأصفر).
        </p>
      </header>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 flex flex-col gap-2 relative overflow-hidden">
          <div className="flex items-center justify-between z-10">
            <span className="text-sm font-semibold text-muted">حصص اليوم</span>
            <CalendarClock size={18} className="text-muted" />
          </div>
          <span className="text-3xl font-bold text-foreground z-10">{totalSessions}</span>
        </div>
        <div className="glass-card p-5 flex flex-col gap-2 relative overflow-hidden">
           <div className="flex items-center justify-between z-10">
             <span className="text-sm font-semibold text-danger">مستحقات الأساتذة غير مدفوعة</span>
             <AlertCircle size={18} className="text-danger" />
           </div>
           <span className="text-3xl font-bold text-foreground z-10">{unpaidTeacherSessions}</span>
           {unpaidTeacherSessions > 0 && (
              <div className="absolute right-0 bottom-0 top-0 left-0 bg-red-500/5 animate-pulse rounded-2xl" />
           )}
        </div>
      </div>

      {/* Main Unified Sheet Data Table -> Mobile First Cards */}
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-center bg-transparent">
          <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
            <CheckCircle2 size={20} className="text-primary"/>
            سجل الحصص الأخير
          </h2>
          {!hasData && (
            <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-semibold">
              بيانات تجريبية (Mock)
            </span>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayRecords.map((record) => (
            <div 
              key={record.id} 
              className={`glass-card p-4 flex flex-col gap-3 transition-colors duration-200 border-r-4 ${
                // Yellow Highlighter Mapping based on `teacher_paid_status`
                record.teacher_paid_status ? "bg-yellow-50/50 border-r-secondary" : "border-r-gray-200"
              }`}
            >
              {/* Card Header: Date & Status */}
              <div className="flex justify-between items-start border-b border-gray-100 pb-2">
                <div>
                   <span className="text-xs font-semibold text-muted block mb-1">{record.date}</span>
                   <span className="font-bold text-primary">S{record.session_number} - {record.class_name}</span>
                </div>
                <div className="flex flex-col items-end gap-2">
                    {record.is_present ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-green-100 text-success text-[10px] font-bold">حاضر ✓</span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-red-100 text-danger text-[10px] font-bold">غـائـب ✗</span>
                    )}
                </div>
              </div>

              {/* Card Body: People */}
              <div className="flex justify-between items-center pt-1">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-muted" />
                    <span className="text-sm font-semibold text-foreground">{record.student_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Assuming School icon is imported or available, otherwise replace with User or similar */}
                    {/* <School size={14} className="text-muted" /> */}
                    <User size={14} className="text-muted" /> {/* Using User as a placeholder */}
                    <span className="text-sm font-medium text-muted">{record.teacher_name}</span>
                  </div>
                </div>
                
                {/* Payment Action */}
                <div className="flex flex-col items-center gap-1 bg-gray-50 p-2 rounded-xl border border-gray-100">
                  <span className="text-[10px] font-bold text-muted">الدفع للأستاذ</span>
                  {record.is_present ? (
                    <TogglePaidButton attendanceId={record.id} isPaid={record.teacher_paid_status} />
                  ) : (
                    <span className="text-xs text-gray-400 font-medium py-2">-</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
