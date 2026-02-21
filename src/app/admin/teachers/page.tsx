import { UserCheck, Plus, Search, ChevronLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";

export const revalidate = 0;

export default async function AdminTeachersPage() {
  const { data: teachers, error } = await supabase
    .from('users')
    .select('id, full_name, phone_username, created_at')
    .eq('role', 'teacher')
    .order('created_at', { ascending: true });

  const dummyData = [
    { id: '1', full_name: 'أستاذ أحمد', phone_username: '0777777777', class_count: 5, pending_payouts: 4 },
    { id: '2', full_name: 'أستاذة محمدي', phone_username: '0555555555', class_count: 2, pending_payouts: 0 },
  ];

  const displayRecords = (teachers && teachers.length > 0 && !error) 
    ? teachers.map(t => ({...t, class_count: 0, pending_payouts: 0})) // Will join classes later
    : dummyData;

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 pb-24">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between mt-2">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <UserCheck className="text-primary" />
            إدارة الأساتذة
          </h1>
          <p className="text-muted text-sm border-r-2 border-primary pr-3 mt-1">
            إضافة وتعديل حسابات الأساتذة ومتابعة مستحقاتهم المالية.
          </p>
        </div>
        
        <button className="bg-primary text-white px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all shadow-sm active:scale-95">
          <Plus size={20} />
          إضافة أستاذ جديد
        </button>
      </header>

      {/* Search Bar */}
      <div className="relative">
        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-muted">
          <Search size={20} />
        </div>
        <input 
          type="text" 
          placeholder="ابحث عن أستاذ بالاسم أو رقم الهاتف..."
          className="w-full h-14 bg-white border border-gray-200 shadow-sm rounded-xl pr-12 pl-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
          dir="rtl"
        />
      </div>

      {/* Mobile-First Teachers List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayRecords.map((teacher) => (
          <div key={teacher.id} className="glass-card p-5 flex flex-col gap-4 hover:border-primary/50 transition-colors cursor-pointer group">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-100 text-primary flex items-center justify-center text-lg font-bold">
                  {teacher.full_name?.charAt(0)}
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-lg text-foreground">{teacher.full_name}</span>
                  <span className="text-sm font-medium text-muted tracking-wider" dir="ltr">{teacher.phone_username}</span>
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                <ChevronLeft size={20} />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2 mt-2 pt-4 border-t border-gray-100">
               <div className="flex flex-col">
                 <span className="text-xs font-semibold text-muted">عدد الأفواج</span>
                 <span className="font-bold text-foreground text-lg">{teacher.class_count}</span>
               </div>
               <div className="flex flex-col">
                 <span className="text-xs font-semibold text-muted">حصص مستحقة الدفع</span>
                 {teacher.pending_payouts > 0 ? (
                    <span className="font-bold text-secondary text-lg flex items-center gap-1">
                      {teacher.pending_payouts} <span className="text-xs">تنبيهات</span>
                    </span>
                 ) : (
                    <span className="font-bold text-success text-lg flex items-center gap-1">
                      0 <span className="text-xs">خالص</span>
                    </span>
                 )}
               </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
