import { Users, Plus, Search, MoreVertical, CreditCard } from "lucide-react";
import { supabase } from "@/lib/supabase";

export const revalidate = 0;

export default async function AdminStudentsPage() {
  const { data: students, error } = await supabase
    .from('users')
    .select('id, full_name, phone_username, created_at')
    .eq('role', 'student')
    .order('created_at', { ascending: false });

  // Fallback demo data while database is empty
  const dummyData = [
    { id: '1', full_name: 'الطالب محمد', phone_username: '0111111111', enrolled_classes: 2, total_paid: "2500 دج" },
    { id: '2', full_name: 'ليلى أحمد', phone_username: '0222222222', enrolled_classes: 1, total_paid: "0 دج" },
  ];

  const displayRecords = (students && students.length > 0 && !error) 
    ? students.map(s => ({...s, enrolled_classes: 0, total_paid: "0 دج"})) 
    : dummyData;

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 pb-24">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between mt-2">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="text-primary" />
            إدارة الطلاب
          </h1>
          <p className="text-muted text-sm border-r-2 border-primary pr-3 mt-1">
            سجل الطلاب، تسجيلاتهم في الأفواج، وحالتهم المالية.
          </p>
        </div>
        
        <button className="bg-primary text-white px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all shadow-sm active:scale-95">
          <Plus size={20} />
          تسجيل طالب جديد
        </button>
      </header>

      {/* Search & Filter Bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-muted">
            <Search size={20} />
          </div>
          <input 
            type="text" 
            placeholder="ابحث عن طالب..."
            className="w-full h-14 bg-white border border-gray-200 shadow-sm rounded-xl pr-12 pl-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
            dir="rtl"
          />
        </div>
      </div>

      {/* Mobile-First Students List */}
      <div className="flex flex-col gap-3">
        {displayRecords.map((student) => (
          <div key={student.id} className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex flex-col gap-3">
            
            {/* Top row: Name and Actions */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-500 flex items-center justify-center font-bold">
                  {student.full_name?.charAt(0)}
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-foreground">{student.full_name}</span>
                  <span className="text-xs text-muted" dir="ltr">{student.phone_username}</span>
                </div>
              </div>
              
              <button className="p-2 text-muted hover:bg-gray-50 rounded-lg">
                 <MoreVertical size={18} />
              </button>
            </div>

            {/* Bottom Row: Stats */}
            <div className="flex items-center gap-2 pt-3 border-t border-gray-50">
               <div className="flex-1 bg-gray-50 rounded-xl p-2 flex flex-col justify-center items-center">
                  <span className="text-[10px] text-muted font-semibold">أفواج مسجلة</span>
                  <span className="font-bold text-primary">{student.enrolled_classes}</span>
               </div>
               <div className="flex-1 bg-gray-50 rounded-xl p-2 flex flex-col justify-center items-center">
                  <span className="text-[10px] text-muted font-semibold">إجمالي المدفوعات</span>
                  <div className="flex items-center gap-1 font-bold text-success">
                    <CreditCard size={12} />
                    <span className="text-sm" dir="ltr">{student.total_paid}</span>
                  </div>
               </div>
            </div>

          </div>
        ))}
      </div>
    </div>
  );
}
