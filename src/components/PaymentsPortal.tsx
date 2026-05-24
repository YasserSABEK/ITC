'use client'

import { useState, useEffect } from 'react'
import { Banknote, TrendingUp, Calendar, ArrowDownLeft, Search, Plus, Printer, Lock, X, Check, Loader2, UserPlus, BookOpen, ChevronRight, AlertCircle } from "lucide-react"
import { createStudent } from '@/app/actions/students'
import { fetchRecentSubscriptions, searchStudents, fetchActiveClasses, fetchPreviousClasses, createStudentSubscription } from '@/app/actions/payments'
import { useSearchParams } from 'next/navigation'

type Student = { id: string; full_name: string; phone_username: string }
type ClassInfo = { id: string; level_group: string; subject: string; teacher_name: string; day_of_week?: number; start_time?: string; end_time?: string; }
type Subscription = {
  id: string;
  amount_paid: number;
  created_at: string;
  student_name: string;
  class_name: string;
  sessions_remaining: number;
  status: string;
}

const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const formatTime = (t?: string) => t ? t.substring(0,5) : '';

export default function PaymentsPortal() {
  const searchParams = useSearchParams()
  const studentIdParam = searchParams ? searchParams.get('studentId') : null

  // State
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [dailyTotal, setDailyTotal] = useState(0)
  const [monthlyTotal, setMonthlyTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  
  // Modal state
  const [showModal, setShowModal] = useState(false)
  
  // Modal - Student Step
  const [students, setStudents] = useState<Student[]>([])
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [studentSearch, setStudentSearch] = useState('')
  
  // Modal - New Student Inline Form
  const [showNewStudentForm, setShowNewStudentForm] = useState(false)
  const [newStudentLoading, setNewStudentLoading] = useState(false)
  const [createdCredentials, setCreatedCredentials] = useState<{ pin: string; phone: string; fullName: string } | null>(null)
  
  // Modal - Class Step
  const [allClasses, setAllClasses] = useState<ClassInfo[]>([])
  const [previousClasses, setPreviousClasses] = useState<ClassInfo[]>([])
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null)
  
  // Modal - Amount Step
  const [amountPaid, setAmountPaid] = useState('')
  const [saving, setSaving] = useState(false)

  // Load today's subscriptions and handle pre-selected student
  useEffect(() => {
    loadData()
    if (studentIdParam) {
      handlePreselectedStudent(studentIdParam)
    }
  }, [studentIdParam])

  async function handlePreselectedStudent(id: string) {
    try {
      const studs = await searchStudents('')
      setStudents(studs)
      
      const formattedClasses = await fetchActiveClasses()
      setAllClasses(formattedClasses)

      const student = studs.find(s => s.id === id)
      if (student) {
        setShowModal(true)
        setSelectedStudent(student)
        setSelectedClass(null)
        setAmountPaid('')
        setStudentSearch('')
        setShowNewStudentForm(false)
        setCreatedCredentials(null)
        await selectStudent(student, formattedClasses)
      }
    } catch (e) {
      console.error("Failed to load preselected student:", e)
    }
  }

  async function loadData() {
    setLoading(true)
    try {
      const { subscriptions, dailyTotal, monthlyTotal } = await fetchRecentSubscriptions()
      setSubscriptions(subscriptions)
      setDailyTotal(dailyTotal)
      setMonthlyTotal(monthlyTotal)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  function sanitizeAlgerianPhone(phone: string) {
    let digits = phone.replace(/\D/g, '')
    if (digits.startsWith('0')) {
      digits = '213' + digits.substring(1)
    } else if (!digits.startsWith('213')) {
      digits = '213' + digits
    }
    return digits
  }

  async function handleContinueWithCreatedStudent() {
    if (createdCredentials) {
      const matched = students.find(s => s.phone_username === createdCredentials.phone)
      if (matched) {
        await selectStudent(matched, allClasses)
      } else if (students.length > 0) {
        await selectStudent(students[0], allClasses)
      }
      setCreatedCredentials(null)
      setShowNewStudentForm(false)
    }
  }

  // Open the "New Payment" modal
  async function openNewPayment(preSelectedStudent?: Student) {
    setShowModal(true)
    setSelectedStudent(preSelectedStudent || null)
    setSelectedClass(null)
    setAmountPaid('')
    setStudentSearch('')
    setShowNewStudentForm(false)
    setCreatedCredentials(null)
    setAllClasses([])
    setPreviousClasses([])
    
    // Load all students
    const studs = await searchStudents('')
    setStudents(studs)

    // Load ALL classes for the dropdown
    const formattedClasses = await fetchActiveClasses()
    setAllClasses(formattedClasses)

    if (preSelectedStudent) {
      await selectStudent(preSelectedStudent, formattedClasses)
    }
  }

  // Handle New Student Creation within the modal
  async function handleCreateStudent(formData: FormData) {
    setNewStudentLoading(true)
    const result = await createStudent(formData)
    setNewStudentLoading(false)
    
    if (result.error) {
      alert(result.error)
      return
    }

    if (result.success && result.pin) {
      setCreatedCredentials({
        pin: result.pin,
        phone: result.phone || '',
        fullName: result.fullName || ''
      })
    }

    // Refresh students list
    const studs = await searchStudents('')
    setStudents(studs)
  }

  // When a student is selected, find their previous classes to enable "Quick Renew"
  async function selectStudent(student: Student, classesPool = allClasses) {
    setSelectedStudent(student)
    
    // Find all distinct subscriptions this student has had
    const historyClasses = await fetchPreviousClasses(student.id)
    if (historyClasses.length > 0) {
      setPreviousClasses(historyClasses)
    } else {
      setPreviousClasses([])
    }
  }

  // Submit the payment
  async function submitPayment() {
    console.log("Submit clicked", { selectedStudent, selectedClass, amountPaid });
    if (!selectedStudent || !selectedClass || !amountPaid) {
      console.log("Missing data, returning early");
      return;
    }
    setSaving(true);

    try {
      const formData = new FormData()
      formData.append('studentId', selectedStudent.id)
      formData.append('classId', selectedClass.id)
      formData.append('amountPaid', amountPaid)
      
      console.log("Calling createStudentSubscription...");
      const result = await createStudentSubscription(formData)
      console.log("Result:", result);

      if (result?.error) {
        alert('حدث خطأ: ' + result.error)
      } else {
        alert('تم تسجيل الدفعة بنجاح!');
        setShowModal(false)
        loadData() // Refresh
      }
    } catch (err: any) {
      console.error("Exception in submitPayment:", err);
      alert('Exception: ' + (err.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  }

  const filteredStudents = students.filter(s => 
    s.full_name?.includes(studentSearch) || s.phone_username?.includes(studentSearch)
  )

  const filteredSubs = subscriptions.filter(s =>
    s.student_name?.includes(searchQuery) || s.class_name?.includes(searchQuery)
  )

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5 pb-24">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Banknote className="text-success" />
            الكاسة والمدفوعات
          </h1>
          <p className="text-muted text-sm border-r-2 border-success pr-3 mt-1">
            تسجيل إشتراكات الطلاب وطباعة الوصولات.
          </p>
        </div>
        
        <button 
          onClick={() => openNewPayment()}
          className="bg-success hover:bg-emerald-600 text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-success/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
        >
           <Plus size={20} />
           <span>إستلام دفعة جديدة</span>
        </button>
      </header>

      {/* Quick Overview Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-success/10 border border-success/20 p-4 rounded-2xl flex flex-col gap-1">
           <div className="flex justify-between items-center">
             <span className="font-semibold text-success text-xs sm:text-sm">صافي الصندوق اليوم</span>
             <TrendingUp size={16} className="text-success" />
           </div>
           <span className="text-xl sm:text-2xl font-bold text-success" dir="ltr">
             {loading ? '...' : `+ ${dailyTotal.toLocaleString()} DA`}
           </span>
        </div>
        
        <div className="bg-white border border-gray-200 p-4 rounded-2xl flex flex-col gap-1 shadow-sm">
           <div className="flex justify-between items-center">
             <span className="font-semibold text-muted text-xs sm:text-sm">مداخيل الشهر</span>
             <Calendar size={16} className="text-muted" />
           </div>
           <span className="text-xl sm:text-2xl font-bold text-foreground" dir="ltr">
             {loading ? '...' : `${monthlyTotal.toLocaleString()} DA`}
           </span>
        </div>
      </div>

      {/* Main Ledger Area */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm flex flex-col overflow-hidden">
        
        {/* Ledger Toolbar */}
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row gap-3 justify-between items-center">
            <div className="relative w-full sm:max-w-md">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث عن طالب أو فوج..." 
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all"
                />
            </div>
            
            <div className="flex gap-2 w-full sm:w-auto">
               <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white border border-gray-200 text-foreground px-4 py-2.5 rounded-xl hover:bg-gray-50 font-medium text-sm transition-all">
                  <Printer size={16} className="text-muted" />
                  <span>طباعة</span>
               </button>
               <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl hover:bg-slate-800 font-medium text-sm shadow-md transition-all active:scale-95">
                  <Lock size={16} />
                  <span>إغلاق الصندوق</span>
               </button>
            </div>
        </div>

        {/* Payment Ledger List */}
        <div className="flex flex-col divide-y divide-gray-100">
          {loading ? (
            <div className="p-8 flex items-center justify-center text-muted">
              <Loader2 className="animate-spin ml-2" size={20} />
              <span>جاري التحميل...</span>
            </div>
          ) : filteredSubs.length === 0 ? (
            <div className="p-8 text-center text-muted">
              <Banknote size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-semibold">لا توجد مدفوعات اليوم بعد</p>
              <p className="text-sm mt-1">اضغط "إستلام دفعة جديدة" لتسجيل أول إشتراك</p>
            </div>
          ) : (
            filteredSubs.map((sub) => (
              <div key={sub.id} className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between">
                <div className="flex items-center gap-3 sm:gap-4">
                   <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                     sub.status === 'completed' ? 'bg-orange-100 text-orange-500' : 'bg-success/10 text-success'
                   }`}>
                      {sub.status === 'completed' ? <Calendar size={18} /> : <ArrowDownLeft size={18} />}
                   </div>
                   <div className="flex flex-col">
                    <span className="font-bold text-foreground text-sm sm:text-base">
                      {sub.student_name}
                    </span>
                    <div className="flex items-center gap-2">
                       <span className="text-xs text-muted">{sub.class_name}</span>
                       {sub.status === 'completed' && (
                         <span className="text-[10px] bg-orange-100 text-orange-600 px-2 py-0.5 rounded-md font-bold">انتهى الاشتراك</span>
                       )}
                    </div>
                   </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                   <span className="font-bold text-success text-sm sm:text-base" dir="ltr">
                     + {Number(sub.amount_paid).toLocaleString()} DA
                   </span>
                   <span className="text-[10px] text-muted">
                     {new Date(sub.created_at).toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })}
                   </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ============ NEW PAYMENT MODAL ============ */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-xl sm:rounded-3xl rounded-t-3xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in slide-in-from-bottom-10 sm:zoom-in-95 duration-200">
            
            <div className="sticky top-0 bg-white/80 backdrop-blur-xl p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between z-10">
              <h2 className="font-bold text-lg text-foreground flex items-center gap-2">
                <Plus size={22} className="text-success" />
                إستلام دفعة جديدة
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X size={20} className="text-muted" />
              </button>
            </div>
            
            <div className="p-5 sm:p-6 space-y-6">
              
              {/* Step 1: Student Search OR Create */}
              {createdCredentials ? (
                <div className="space-y-6 text-right animate-in fade-in duration-200">
                  <div className="text-center space-y-2">
                    <div className="w-12 h-12 bg-success/10 text-success rounded-full flex items-center justify-center mx-auto">
                      <Check size={28} />
                    </div>
                    <h3 className="font-extrabold text-xl text-foreground">تم تسجيل الطالب بنجاح!</h3>
                    <p className="text-muted text-xs">تم إنشاء الحساب وتوليد رمز سري آمن للدخول.</p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/60 p-5 rounded-2xl space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <span className="text-muted text-xs font-bold">اسم الطالب:</span>
                      <span className="font-bold text-foreground text-sm">{createdCredentials.fullName}</span>
                    </div>
                    
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <span className="text-muted text-xs font-bold">رقم الهاتف (اسم المستخدم):</span>
                      <span className="font-bold text-foreground text-sm" dir="ltr">{createdCredentials.phone}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-muted text-xs font-bold">الرمز السري المؤقت (PIN):</span>
                      <span className="font-black text-lg text-primary bg-primary/10 px-3 py-1 rounded-lg" dir="ltr">
                        {createdCredentials.pin}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <a
                      href={`https://wa.me/${sanitizeAlgerianPhone(createdCredentials.phone)}?text=${encodeURIComponent(
                        `مرحباً ${createdCredentials.fullName}، تم تسجيلك في مدرسة ITC بنجاح!\n\nبيانات الدخول الخاصة بك:\nرقم الهاتف: ${createdCredentials.phone}\nالرمز السري (PIN): ${createdCredentials.pin}\n\nيرجى الاحتفاظ بهذه البيانات لتسجيل حضورك في المدرسة.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-12 bg-success hover:bg-emerald-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-success/15 transition-all text-sm"
                    >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.6.95 3.488 1.449 5.416 1.451 5.516.002 10.002-4.482 10.006-9.999.002-2.673-1.04-5.184-2.936-7.081-1.897-1.897-4.41-2.938-7.087-2.939-5.52 0-10.005 4.48-10.008 9.997-.001 1.92.502 3.793 1.457 5.404L1.716 21.96l6.096-1.602zM17.067 14c-.277-.139-1.643-.811-1.897-.904-.253-.093-.438-.139-.623.139-.185.277-.714.903-.876 1.088-.162.185-.323.208-.6.069-.277-.139-1.17-.431-2.228-1.374-.824-.735-1.38-1.643-1.542-1.92-.162-.277-.017-.427.121-.565.125-.124.277-.323.416-.485.139-.162.185-.277.277-.462.093-.185.046-.347-.023-.485-.069-.139-.623-1.501-.853-2.056-.224-.539-.452-.465-.623-.474-.162-.008-.347-.009-.531-.009-.185 0-.485.069-.739.347-.254.277-.969.947-.969 2.31 0 1.363.993 2.679 1.132 2.864.139.185 1.954 2.985 4.733 4.185.661.285 1.178.456 1.579.583.664.211 1.269.182 1.747.111.533-.079 1.643-.671 1.874-1.319.231-.648.231-1.203.162-1.319-.069-.116-.254-.185-.531-.324z"/>
                      </svg>
                      <span>مشاركة الحساب عبر الواتساب</span>
                    </a>

                    <button
                      onClick={handleContinueWithCreatedStudent}
                      className="w-full h-12 bg-primary hover:bg-primary/95 text-white rounded-xl font-bold flex items-center justify-center gap-1 transition-all text-sm"
                    >
                      <span>الاستمرار وتحديد الفوج</span>
                      <ChevronRight size={16} className="rotate-180" />
                    </button>
                  </div>
                </div>
              ) : !selectedStudent ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-base text-foreground">1. حدد الطالب</label>
                    <button 
                      onClick={() => setShowNewStudentForm(!showNewStudentForm)}
                      className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg flex items-center gap-1 hover:bg-primary/20 transition-colors"
                    >
                      <UserPlus size={14} />
                      {showNewStudentForm ? 'العودة للبحث' : 'طالب جديد'}
                    </button>
                  </div>

                  {showNewStudentForm ? (
                    <form action={handleCreateStudent} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-3">
                       <input 
                         type="text" name="fullName" required placeholder="اسم الطالب الكامل" 
                         className="w-full h-12 bg-white border border-gray-200 rounded-xl px-4 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                       />
                       <input 
                         type="tel" name="phone" required placeholder="رقم الهاتف (مثال: 0777...)" dir="ltr"
                         className="w-full h-12 bg-white border border-gray-200 rounded-xl px-4 text-sm text-right focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                       />
                       <button 
                         type="submit" disabled={newStudentLoading}
                         className="w-full h-12 bg-primary text-white rounded-xl font-bold flex items-center justify-center hover:bg-primary/90 transition-all disabled:opacity-50"
                       >
                         {newStudentLoading ? <Loader2 size={18} className="animate-spin" /> : 'إنشاء واختيار'}
                       </button>
                    </form>
                  ) : (
                    <>
                      <div className="relative">
                        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                        <input
                          type="text"
                          value={studentSearch}
                          onChange={(e) => setStudentSearch(e.target.value)}
                          placeholder="ابحث بالاسم أو رقم الهاتف..."
                          className="w-full pr-12 pl-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-success/20 focus:border-success text-sm transition-all shadow-sm"
                          autoFocus
                        />
                      </div>
                      
                      <div className="max-h-64 overflow-y-auto rounded-2xl border border-gray-100 bg-white divide-y divide-gray-50 shadow-inner">
                        {filteredStudents.length === 0 ? (
                          <div className="p-8 text-center flex flex-col items-center justify-center">
                             <UserPlus size={32} className="text-gray-300 mb-2" />
                             <p className="text-muted text-sm font-medium">غير مسجل مسبقاً</p>
                             <button onClick={() => setShowNewStudentForm(true)} className="text-primary text-xs font-bold mt-2">تسجيل كطالب جديد</button>
                          </div>
                        ) : (
                          filteredStudents.map((s) => (
                            <button
                              key={s.id}
                              onClick={() => selectStudent(s)}
                              className="w-full flex items-center justify-between p-3.5 hover:bg-success/5 transition-colors text-right group"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-500 flex items-center justify-center font-bold text-sm flex-shrink-0 group-hover:bg-success/20 group-hover:text-success transition-colors">
                                  {s.full_name?.charAt(0)}
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-bold text-foreground text-sm">{s.full_name}</span>
                                  <span className="text-xs text-muted" dir="ltr">{s.phone_username}</span>
                                </div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Selected Student Badge */}
                  <div className="flex items-center justify-between bg-success/10 border border-success/30 p-3 sm:p-4 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-success text-white flex items-center justify-center shrink-0">
                         <Check size={20} />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs text-success font-bold uppercase tracking-wider">الطالب المحدد</span>
                        <span className="font-bold text-base text-foreground">{selectedStudent.full_name}</span>
                      </div>
                    </div>
                    <button onClick={() => { setSelectedStudent(null); setSelectedClass(null); setPreviousClasses([]) }} className="text-sm font-bold text-muted hover:text-foreground transition-colors bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm">
                      تغيير
                    </button>
                  </div>

                  {/* Step 2: Select Class */}
                  <div className="space-y-3">
                    <label className="font-bold text-base text-foreground">2. إختر الفوج / المادة</label>
                    <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                        
                        {/* Quick Renew Section */}
                        {previousClasses.length > 0 && (
                          <div className="mb-4">
                            <p className="text-xs font-bold text-success mb-2 px-1">تجديد إشتراك سابق (Quick Renew)</p>
                            <div className="space-y-2">
                              {previousClasses.map((cls) => (
                                <button
                                  key={`prev-${cls.id}`}
                                  onClick={() => setSelectedClass(cls)}
                                  className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-right ${
                                    selectedClass?.id === cls.id 
                                      ? 'border-success bg-success/5 ring-2 ring-success/20 shadow-sm' 
                                      : 'border-success/30 bg-success/5 hover:border-success/60'
                                  }`}
                                >
                                  <div className="flex items-start gap-3">
                                    <BookOpen size={20} className={selectedClass?.id === cls.id ? 'text-success mt-0.5' : 'text-success/50 mt-0.5'} />
                                    <div className="flex flex-col">
                                      <span className="font-bold text-sm text-foreground">{cls.subject} - {cls.level_group}</span>
                                      <span className="text-xs text-muted font-medium mt-0.5">أستاذ: {cls.teacher_name}</span>
                                    </div>
                                  </div>
                                  {selectedClass?.id === cls.id && <Check size={20} className="text-success" />}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* All Classes Section */}
                        <p className="text-xs font-bold text-muted mb-2 px-1">تسجيل في فوج جديد</p>
                        {allClasses.filter(c => !previousClasses.find(pc => pc.id === c.id)).map((cls) => (
                          <button
                            key={cls.id}
                            onClick={() => setSelectedClass(cls)}
                            className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-right ${
                              selectedClass?.id === cls.id 
                                ? 'border-success bg-success/5 ring-2 ring-success/20 shadow-sm' 
                                : 'border-gray-200 bg-white hover:border-success/40'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <BookOpen size={20} className={selectedClass?.id === cls.id ? 'text-success mt-0.5' : 'text-gray-400 mt-0.5'} />
                              <div className="flex flex-col">
                                <span className="font-bold text-sm text-foreground">{cls.subject} - {cls.level_group}</span>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-xs text-muted font-medium">أستاذ: {cls.teacher_name}</span>
                                  {cls.day_of_week !== undefined && (
                                    <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded-md text-muted">
                                      {DAYS[cls.day_of_week]} {formatTime(cls.start_time)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            {selectedClass?.id === cls.id && <Check size={20} className="text-success" />}
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Step 3: Amount */}
                  {selectedClass && (
                    <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4">
                      <label className="font-bold text-base text-foreground">3. المبلغ المدفوع للصندوق</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-success font-bold">DA</span>
                        <input
                          type="number"
                          value={amountPaid}
                          onChange={(e) => setAmountPaid(e.target.value)}
                          placeholder="مثلاً: 2500"
                          className="w-full py-4 px-12 rounded-2xl border-2 border-success/20 bg-success/5 focus:bg-white focus:outline-none focus:border-success focus:ring-4 focus:ring-success/10 text-2xl font-black text-center text-foreground transition-all"
                          dir="ltr"
                        />
                      </div>
                    </div>
                  )}

                  {/* Submit */}
                  {selectedClass && amountPaid && (
                    <div className="pt-2">
                      <button
                        onClick={submitPayment}
                        disabled={saving}
                        className="w-full h-14 bg-success hover:bg-emerald-600 text-white font-bold rounded-2xl shadow-xl shadow-success/20 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-lg"
                      >
                        {saving ? (
                          <Loader2 className="animate-spin" size={24} />
                        ) : (
                          <>
                            <Check size={24} />
                            <span>تأكيد الدفعة (8 حصص)</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
