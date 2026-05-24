'use client'

import { useState, useEffect } from 'react'
import { Users, X, Loader2, Phone, Calendar, AlertCircle } from 'lucide-react'
import { fetchClassAttendees } from '@/app/actions/classes'

type Attendee = {
  id: string
  sessions_remaining: number
  status: string
  amount_paid: number
  created_at: string
  users: {
    id: string
    full_name: string
    phone_username: string
  }
}

export default function ClassAttendeesModal({ classId, className }: { classId: string, className: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [attendees, setAttendees] = useState<Attendee[]>([])

  useEffect(() => {
    if (isOpen) {
      loadAttendees()
    }
  }, [isOpen])

  async function loadAttendees() {
    setLoading(true)
    try {
      const data = await fetchClassAttendees(classId)
      // Filter out duplicate students, keeping only their most recent subscription
      const uniqueStudents = new Map<string, Attendee>()
      for (const sub of data) {
        const studentId = (sub.users as any).id
        if (!uniqueStudents.has(studentId)) {
          uniqueStudents.set(studentId, sub as any)
        }
      }
      setAttendees(Array.from(uniqueStudents.values()))
    } catch (error) {
      console.error(error)
    }
    setLoading(false)
  }

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="text-xs font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg flex items-center gap-1 border border-blue-100 transition-colors"
      >
        <Users size={14} /> 
        الطلاب
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200" dir="rtl">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-2 text-foreground font-bold">
                <Users size={20} className="text-blue-500"/>
                طلاب الفوج: <span className="text-primary">{className}</span>
              </div>
              <button 
                onClick={() => setIsOpen(false)} 
                className="p-2 text-muted hover:bg-gray-200 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-5 flex flex-col gap-4 max-h-[70vh] overflow-y-auto bg-slate-50">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted gap-3">
                  <Loader2 size={32} className="animate-spin text-primary" />
                  <span className="font-medium text-sm">جاري تحميل القائمة...</span>
                </div>
              ) : attendees.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted bg-white rounded-2xl border border-gray-100">
                  <Users size={48} className="opacity-20 mb-3" />
                  <p className="font-bold text-foreground">لا يوجد طلاب مسجلين</p>
                  <p className="text-sm">لم يتم تسجيل أي طالب في هذا الفوج حتى الآن.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center px-1 mb-1">
                    <span className="text-xs font-bold text-muted">العدد الإجمالي: {attendees.length} طلاب</span>
                  </div>
                  
                  {attendees.map((attendee) => {
                    const student = attendee.users as any;
                    const isExpired = attendee.sessions_remaining <= 0;
                    
                    return (
                      <div key={attendee.id} className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm flex items-center justify-between hover:border-blue-200 transition-colors">
                        <div className="flex items-center gap-3 w-1/2">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 ${
                            isExpired ? 'bg-red-100 text-danger' : 'bg-blue-100 text-blue-600'
                          }`}>
                            {student.full_name?.charAt(0)}
                          </div>
                          <div className="flex flex-col truncate">
                            <span className="font-bold text-foreground text-sm truncate">{student.full_name}</span>
                            <div className="flex items-center gap-1 text-xs text-muted" dir="ltr">
                              <span className="truncate">{student.phone_username}</span>
                              <Phone size={10} />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 lg:gap-6 justify-end w-1/2">
                           <div className="flex flex-col items-end">
                             <span className="text-[10px] text-muted font-semibold mb-0.5">الحصص المتبقية</span>
                             {isExpired ? (
                               <span className="text-xs font-bold bg-red-100 text-danger px-2 py-0.5 rounded-md flex items-center gap-1">
                                 <AlertCircle size={12} /> انتهى
                               </span>
                             ) : (
                               <span className="text-sm font-black text-success flex items-center gap-1">
                                 {attendee.sessions_remaining} <span className="text-xs font-medium text-muted">/ 8</span>
                               </span>
                             )}
                           </div>
                           
                           <div className="hidden sm:flex flex-col items-end">
                             <span className="text-[10px] text-muted font-semibold mb-0.5">تاريخ التسجيل</span>
                             <span className="text-xs font-medium text-foreground flex items-center gap-1">
                               <Calendar size={12} className="text-muted" />
                               {new Date(attendee.created_at).toLocaleDateString('ar-DZ')}
                             </span>
                           </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
            {/* Footer */}
            <div className="p-4 border-t border-gray-100 bg-white flex justify-end">
               <button 
                 onClick={() => setIsOpen(false)}
                 className="px-6 py-2 bg-gray-100 text-foreground font-bold rounded-xl hover:bg-gray-200 transition-colors"
               >
                 إغلاق
               </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
