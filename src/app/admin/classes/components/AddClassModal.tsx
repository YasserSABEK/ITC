'use client'

import { useState } from 'react'
import { createClass } from '@/app/actions/classes'
import { Plus, X, Loader2, BookOpen } from 'lucide-react'

type Teacher = { id: string, full_name: string }
type Room = { id: string, name: string }
type Subject = { id: string, name: string }

export default function AddClassModal({ teachers, rooms, subjects }: { teachers: Teacher[], rooms: Room[], subjects: Subject[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [schedules, setSchedules] = useState([{ dayOfWeek: 1, startTime: '10:00', endTime: '12:00' }])

  const addSchedule = () => setSchedules([...schedules, { dayOfWeek: 1, startTime: '10:00', endTime: '12:00' }])
  const removeSchedule = (index: number) => setSchedules(schedules.filter((_, i) => i !== index))
  const updateSchedule = (index: number, field: string, value: string | number) => {
    const newSchedules = [...schedules]
    newSchedules[index] = { ...newSchedules[index], [field]: value }
    setSchedules(newSchedules)
  }

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError('')
    const { error } = await createClass(formData)
    setLoading(false)
    if (error) {
      setError(error)
    } else {
      setIsOpen(false)
    }
  }

  const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="bg-primary text-white px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all shadow-sm active:scale-95"
      >
        <Plus size={20} />
        إنشاء فوج جديد
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200" dir="rtl">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-2 text-foreground font-bold">
                <BookOpen size={20} className="text-primary"/>
                إنشاء فوج جديد
              </div>
              <button onClick={() => setIsOpen(false)} className="p-2 text-muted hover:bg-gray-200 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <form action={handleSubmit} className="p-5 flex flex-col gap-4 max-h-[80vh] overflow-y-auto">
              <input type="hidden" name="schedules" value={JSON.stringify(schedules)} />
              
              {error && (
                <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium border border-red-100">
                  {error}
                </div>
              )}
              
              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground">المادة</label>
                <select 
                  name="subject"
                  required
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all appearance-none"
                >
                  <option value="">اختر المادة...</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground">المستوى / الفوج</label>
                <input 
                  type="text" 
                  name="levelGroup"
                  required
                  placeholder="مثال: 3AS G1" 
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground">الأستاذ المؤطر</label>
                <select 
                  name="teacherId"
                  required
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all appearance-none"
                >
                  <option value="">اختر الأستاذ...</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>{t.full_name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-foreground">القاعة (اختياري)</label>
                <select 
                  name="roomId"
                  className="w-full h-12 bg-gray-50 border border-gray-200 rounded-xl px-4 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all appearance-none"
                >
                  <option value="">قاعة غير محددة</option>
                  {rooms.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-3">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-xs font-bold text-muted uppercase tracking-wider">أوقات الفوج</p>
                  <button 
                    type="button" 
                    onClick={addSchedule} 
                    className="text-xs text-primary font-bold flex items-center gap-1 hover:bg-primary/10 px-2 py-1 rounded transition-colors"
                  >
                     <Plus size={14} /> إضافة توقيت
                  </button>
                </div>
                
                {schedules.map((schedule, index) => (
                  <div key={index} className="space-y-3 pb-4 border-b border-gray-200 last:border-0 last:pb-0 relative pt-2">
                    {index > 0 && (
                      <button 
                        type="button" 
                        onClick={() => removeSchedule(index)} 
                        className="absolute top-0 left-0 text-red-500 hover:bg-red-50 p-1.5 rounded-full transition-colors"
                        title="حذف هذا التوقيت"
                      >
                        <X size={14} />
                      </button>
                    )}
                    
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-foreground">اليوم</label>
                      <select 
                        value={schedule.dayOfWeek}
                        onChange={(e) => updateSchedule(index, 'dayOfWeek', parseInt(e.target.value))}
                        className="w-full h-10 bg-white border border-gray-200 rounded-lg px-3 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all appearance-none"
                      >
                        {days.map((day, ix) => (
                          <option key={ix} value={ix}>{day}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground">من الساعة</label>
                        <input 
                          type="time" 
                          value={schedule.startTime}
                          onChange={(e) => updateSchedule(index, 'startTime', e.target.value)}
                          className="w-full h-10 bg-white border border-gray-200 rounded-lg px-3 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground">إلى الساعة</label>
                        <input 
                          type="time" 
                          value={schedule.endTime}
                          onChange={(e) => updateSchedule(index, 'endTime', e.target.value)}
                          className="w-full h-10 bg-white border border-gray-200 rounded-lg px-3 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-center"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full h-12 mt-2 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70"
              >
                {loading ? <Loader2 size={20} className="animate-spin" /> : 'إنشاء وحفظ'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
