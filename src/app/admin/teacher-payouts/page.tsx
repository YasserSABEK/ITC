'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Highlighter, Check, Loader2, Users, Banknote, AlertCircle } from "lucide-react"

type PayoutRow = {
  id: string;
  teacher_name: string;
  student_name: string;
  class_name: string;
  cycle_completed_date: string;
  status: 'pending' | 'paid';
}

export default function AdminTeacherPayoutsPage() {
  const supabase = createClient()
  
  const [payouts, setPayouts] = useState<PayoutRow[]>([])
  const [loading, setLoading] = useState(true)
  const [highlightingId, setHighlightingId] = useState<string | null>(null)
  const [showPaid, setShowPaid] = useState(false)

  useEffect(() => {
    loadPayouts()
  }, [])

  async function loadPayouts() {
    setLoading(true)
    
    const { data } = await supabase
      .from('teacher_payouts')
      .select('id, cycle_completed_date, status, teacher_id, student_id, class_id')
      .order('created_at', { ascending: false })

    if (!data) { setLoading(false); return }

    const enriched: PayoutRow[] = []
    for (const p of data) {
      const { data: teacher } = await supabase.from('users').select('full_name').eq('id', p.teacher_id).single()
      const { data: student } = await supabase.from('users').select('full_name').eq('id', p.student_id).single()
      const { data: cls } = await supabase.from('classes').select('subject, level_group').eq('id', p.class_id).single()

      enriched.push({
        id: p.id,
        teacher_name: teacher?.full_name || 'غير محدد',
        student_name: student?.full_name || 'مجهول',
        class_name: cls ? `${cls.subject} - ${cls.level_group}` : 'غير محدد',
        cycle_completed_date: p.cycle_completed_date,
        status: p.status
      })
    }
    setPayouts(enriched)
    setLoading(false)
  }

  async function highlightAsPaid(payoutId: string) {
    setHighlightingId(payoutId)

    const { error } = await supabase
      .from('teacher_payouts')
      .update({ 
        status: 'paid',
        paid_at: new Date().toISOString()
      })
      .eq('id', payoutId)

    if (error) {
      alert('خطأ: ' + error.message)
    } else {
      setPayouts(prev => prev.map(p => 
        p.id === payoutId ? { ...p, status: 'paid' } : p
      ))
    }
    setHighlightingId(null)
  }

  const pending = payouts.filter(p => p.status === 'pending')
  const paid = payouts.filter(p => p.status === 'paid')
  const displayList = showPaid ? paid : pending

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5 pb-24">
      {/* Header */}
      <header className="flex flex-col gap-1 mt-2">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Highlighter className="text-secondary" />
          مستحقات الأساتذة (الماركور الأصفر)
        </h1>
        <p className="text-muted text-sm border-r-2 border-secondary pr-3 mt-1">
          الأساتذة الذين أكملوا دورة 8 حصص مع طلابهم. إضغط للتسديد.
        </p>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex flex-col gap-1">
          <div className="flex justify-between items-center">
            <span className="font-semibold text-amber-700 text-xs sm:text-sm">في الإنتظار</span>
            <AlertCircle size={16} className="text-amber-500" />
          </div>
          <span className="text-2xl font-bold text-amber-700">{pending.length}</span>
        </div>
        <div className="bg-success/10 border border-success/20 p-4 rounded-2xl flex flex-col gap-1">
          <div className="flex justify-between items-center">
            <span className="font-semibold text-success text-xs sm:text-sm">تم التسديد</span>
            <Check size={16} className="text-success" />
          </div>
          <span className="text-2xl font-bold text-success">{paid.length}</span>
        </div>
      </div>

      {/* Toggle */}
      <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
        <button
          onClick={() => setShowPaid(false)}
          className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all ${!showPaid ? 'bg-white shadow-sm text-foreground' : 'text-muted'}`}
        >
          في الإنتظار ({pending.length})
        </button>
        <button
          onClick={() => setShowPaid(true)}
          className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all ${showPaid ? 'bg-white shadow-sm text-foreground' : 'text-muted'}`}
        >
          تم التسديد ({paid.length})
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-muted">
          <Loader2 className="animate-spin ml-2" size={24} />
          <span>جاري التحميل...</span>
        </div>
      ) : displayList.length === 0 ? (
        <div className="glass-card p-8 text-center text-muted">
          <Banknote size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-semibold">{showPaid ? 'لا توجد تسديدات بعد' : 'لا توجد مستحقات معلقة 🎉'}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {displayList.map((payout) => (
            <div
              key={payout.id}
              className={`glass-card p-4 flex items-center justify-between transition-all border-r-4 ${
                payout.status === 'paid' 
                  ? 'border-r-secondary bg-yellow-50/50' 
                  : 'border-r-amber-400'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                  payout.status === 'paid' ? 'bg-secondary/10 text-secondary' : 'bg-amber-100 text-amber-600'
                }`}>
                  <Users size={18} />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-foreground text-sm">أستاذ: {payout.teacher_name}</span>
                  <span className="text-xs text-muted">
                    عن الطالب {payout.student_name} • {payout.class_name}
                  </span>
                  <span className="text-[10px] text-muted mt-0.5">
                    أكمل 8 حصص: {new Date(payout.cycle_completed_date).toLocaleDateString('ar-DZ')}
                  </span>
                </div>
              </div>
              
              {/* Yellow Highlighter Button */}
              {payout.status === 'paid' ? (
                <span className="bg-secondary/10 text-secondary px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1">
                  <Check size={14} />
                  مُسدّد
                </span>
              ) : (
                <button
                  onClick={() => highlightAsPaid(payout.id)}
                  disabled={highlightingId === payout.id}
                  className="bg-secondary hover:bg-yellow-500 text-white px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all active:scale-95 shadow-md shadow-secondary/20 disabled:opacity-50"
                >
                  {highlightingId === payout.id ? (
                    <Loader2 className="animate-spin" size={16} />
                  ) : (
                    <>
                      <Highlighter size={16} />
                      <span>تسديد</span>
                    </>
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
