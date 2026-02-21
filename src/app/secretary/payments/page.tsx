import { Banknote, TrendingUp, Calendar, ArrowUpRight, ArrowDownLeft, Search, Plus, Printer, Lock } from "lucide-react";

export default function AdminPaymentsPage() {
  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5 pb-24">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Banknote className="text-success" />
            سجل المدفوعات (الكاسة)
          </h1>
          <p className="text-muted text-sm border-r-2 border-success pr-3 mt-1">
            مراقبة التدفق المالي، مداخيل الطلاب، ومستحقات الأساتذة بدقة.
          </p>
        </div>
        
        {/* Primary Action Button (Add Payment) */}
        <button className="bg-success hover:bg-emerald-600 text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-success/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto">
           <Plus size={20} />
           <span>إستلام دفعة جديدة</span>
        </button>
      </header>

      {/* Quick Overview Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-success/10 border border-success/20 p-4 rounded-2xl flex flex-col gap-1 relative overflow-hidden">
           <div className="flex justify-between items-center z-10">
             <span className="font-semibold text-success text-xs sm:text-sm">صافي الصندوق اليوم</span>
             <TrendingUp size={16} className="text-success" />
           </div>
           {/* Calculated as Inflow - Outflow */}
           <span className="text-xl sm:text-2xl font-bold text-success z-10" dir="ltr">+ 11,500 DA</span>
        </div>
        
        <div className="bg-white border border-gray-200 p-4 rounded-2xl flex flex-col gap-1 shadow-sm">
           <div className="flex justify-between items-center">
             <span className="font-semibold text-muted text-xs sm:text-sm">مداخيل الشهر</span>
             <Calendar size={16} className="text-muted" />
           </div>
           <span className="text-xl sm:text-2xl font-bold text-foreground" dir="ltr">120,500 DA</span>
        </div>
      </div>

      {/* Main Ledger Area */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm flex flex-col overflow-hidden">
        
        {/* Ledger Toolbar (Search & Actions) */}
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row gap-3 justify-between items-center">
            {/* Search Bar */}
            <div className="relative w-full sm:max-w-md">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
                <input 
                  type="text" 
                  placeholder="بحث عن طالب، أستاذ، أو رقم وصل..." 
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm transition-all"
                />
            </div>
            
            {/* Secondary Actions */}
            <div className="flex gap-2 w-full sm:w-auto">
               <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white border border-gray-200 text-foreground px-4 py-2.5 rounded-xl hover:bg-gray-50 font-medium text-sm transition-all">
                  <Printer size={16} className="text-muted" />
                  <span>طباعة التقارير</span>
               </button>
               <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl hover:bg-slate-800 font-medium text-sm shadow-md transition-all active:scale-95">
                  <Lock size={16} />
                  <span>إغلاق الصندوق</span>
               </button>
            </div>
        </div>

        {/* Payment Ledger List */}
        <div className="flex flex-col divide-y divide-gray-100">
          
           {/* Transaction: IN (Student Paid) */}
           <div className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between group">
              <div className="flex items-center gap-3 sm:gap-4">
                 <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center text-success flex-shrink-0">
                    <ArrowDownLeft size={18} />
                 </div>
                 <div className="flex flex-col">
                   <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm sm:text-base">إشتراك طالب: محمد أمين</span>
                      <span className="bg-gray-100 text-muted text-[10px] px-2 py-0.5 rounded-md font-mono hidden sm:block">#INV-204</span>
                   </div>
                   <span className="text-xs text-muted">حصص إنجليزية - أستاذ أحمد</span>
                 </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                 <span className="font-bold text-success text-sm sm:text-base" dir="ltr">+ 4,000 DA</span>
                 <span className="text-[10px] text-muted">اليوم 10:30 ص</span>
              </div>
           </div>

           {/* Transaction: OUT (Teacher Payout) */}
           <div className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between group">
              <div className="flex items-center gap-3 sm:gap-4">
                 <div className="w-10 h-10 rounded-full bg-danger/10 flex items-center justify-center text-danger flex-shrink-0">
                    <ArrowUpRight size={18} />
                 </div>
                 <div className="flex flex-col">
                   <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm sm:text-base">مستحقات أستاذ: كمال فيزياء</span>
                      <span className="bg-gray-100 text-muted text-[10px] px-2 py-0.5 rounded-md font-mono hidden sm:block">#PAY-089</span>
                   </div>
                   <span className="text-xs text-muted">عن 4 حصص (فوج BAC)</span>
                 </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                 <span className="font-bold text-danger text-sm sm:text-base" dir="ltr">- 5,000 DA</span>
                 <span className="text-[10px] text-muted">أمس 16:15 م</span>
              </div>
           </div>

           {/* Transaction: IN (Student Paid) */}
           <div className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between group">
              <div className="flex items-center gap-3 sm:gap-4">
                 <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center text-success flex-shrink-0">
                    <ArrowDownLeft size={18} />
                 </div>
                 <div className="flex flex-col">
                   <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm sm:text-base">إشتراك طالبة: سارة بن علي</span>
                      <span className="bg-gray-100 text-muted text-[10px] px-2 py-0.5 rounded-md font-mono hidden sm:block">#INV-203</span>
                   </div>
                   <span className="text-xs text-muted">لغة إسبانية - أستاذة نورة</span>
                 </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                 <span className="font-bold text-success text-sm sm:text-base" dir="ltr">+ 2,500 DA</span>
                 <span className="text-[10px] text-muted">أمس 14:00 م</span>
              </div>
           </div>

        </div>

      </div>

    </div>
  );
}
