import { School, Plus, Search, Layers, UserCheck, ChevronDown, BookOpen } from "lucide-react";

export default function AdminClassesPage() {
  // Mock Grouped Data for Classes
  const groupedClasses = [
    {
      subject: "اللغة الإنجليزية",
      level: "متوسط",
      color: "text-blue-600 bg-blue-100 border-blue-200",
      count: 3,
      classes: [
        { id: '1', name: 'A1 English', teacher: 'أستاذ أحمد', room: 'قاعة 1 (Kids)', studentCount: 15, schedule: "السبت, الثلاثاء" },
        { id: '2', name: 'A2 English', teacher: 'أستاذ أحمد', room: 'قاعة 4 (Bleu)', studentCount: 12, schedule: "الأحد, الأربعاء" },
        { id: '3', name: 'B1 English', teacher: 'أستاذة سارة', room: 'قاعة 2 (Petit)', studentCount: 8, schedule: "الإثنين, الخميس" },
      ]
    },
    {
      subject: "الدعم المدرسي",
      level: "الطور الثانوي",
      color: "text-amber-600 bg-amber-100 border-amber-200",
      count: 2,
      classes: [
        { id: '4', name: 'رياضيات BAC', teacher: 'أستاذ كمال', room: 'قاعة 3 (Grand)', studentCount: 22, schedule: "الجمعة" },
        { id: '5', name: 'فيزياء BAC', teacher: 'أستاذ كمال', room: 'قاعة 3 (Grand)', studentCount: 18, schedule: "الجمعة" },
      ]
    },
    {
      subject: "اللغة الفرنسية",
      level: "إبتدائي",
      color: "text-rose-600 bg-rose-100 border-rose-200",
      count: 1,
      classes: [
        { id: '6', name: 'Decibel 4', teacher: 'أستاذة محمدي', room: 'قاعة 2 (Petit)', studentCount: 10, schedule: "السبت" },
      ]
    }
  ];

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 pb-24">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between mt-2 px-1">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <Layers className="text-primary" size={24} />
            إدارة الأفواج (Classes)
          </h1>
          <p className="text-muted text-xs sm:text-sm border-r-2 border-primary pr-3 mt-1">
            تصنيف وتنظيم الأفواج الدراسية حسب المادة والمستوى.
          </p>
        </div>
        
        <button className="bg-primary text-white px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all shadow-sm active:scale-95">
          <Plus size={20} />
          إنشاء فوج جديد
        </button>
      </header>

      {/* Search Bar */}
      <div className="relative">
        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-muted">
          <Search size={20} />
        </div>
        <input 
          type="text" 
          placeholder="ابحث عن فوج بـ الاسم، المادة، أو الأستاذ..."
          className="w-full h-12 sm:h-14 bg-white border border-gray-200 shadow-sm rounded-xl pr-12 pl-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200 text-sm sm:text-base"
          dir="rtl"
        />
      </div>

      {/* Grouped Classes Accordion View */}
      <div className="flex flex-col gap-4 mt-4">
        
        {groupedClasses.map((group, i) => (
          <div key={i} className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
            
            {/* Group Header (Accordion Toggle) */}
            <div className={`p-4 border-b border-gray-100 flex justify-between items-center cursor-pointer hover:bg-gray-50/50 transition-colors`}>
               <div className="flex items-center gap-3">
                 <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${group.color}`}>
                   <BookOpen size={20} />
                 </div>
                 <div className="flex flex-col">
                   <h2 className="font-bold text-foreground text-base sm:text-lg">{group.subject}</h2>
                   <span className="text-xs text-muted font-medium">{group.level}</span>
                 </div>
               </div>
               
               <div className="flex items-center gap-4">
                 <span className="text-xs font-bold text-muted bg-gray-100 px-3 py-1 rounded-full">{group.count} أفواج</span>
                 <ChevronDown size={20} className="text-muted" />
               </div>
            </div>

            {/* Group Content (Classes) */}
            <div className="p-4 bg-gray-50/30 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
               {group.classes.map((cls) => (
                 <div key={cls.id} className="bg-white border border-gray-100 rounded-xl p-3 sm:p-4 hover:border-primary/40 transition-colors shadow-sm group cursor-pointer relative overflow-hidden">
                    <div className={`absolute top-0 right-0 w-1 h-full ${group.color.split(' ')[0].replace('text-', 'bg-')}`}></div>
                    
                    <div className="pl-1 pr-2">
                      <div className="flex justify-between items-start mb-3">
                         <span className="font-bold text-foreground text-base sm:text-lg">{cls.name}</span>
                         <span className="text-xs font-bold bg-gray-50 text-muted px-2 py-1 rounded-lg flex items-center gap-1 border border-gray-100">
                           <UsersIcon size={12} /> {cls.studentCount}
                         </span>
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2 text-sm">
                           <UserCheck size={14} className="text-muted" />
                           <span className="font-medium text-foreground">{cls.teacher}</span>
                        </div>
                        <div className="flex items-center justify-between mt-1 pt-2 border-t border-gray-50">
                           <div className="flex items-center gap-1 text-xs text-muted bg-gray-50 px-2 py-1 rounded-md">
                             <School size={12} />
                             <span>{cls.room}</span>
                           </div>
                           <div className="text-[10px] font-bold text-primary tracking-wide">
                             {cls.schedule}
                           </div>
                        </div>
                      </div>
                    </div>
                 </div>
               ))}
            </div>

          </div>
        ))}
        
      </div>
    </div>
  );
}

// Inline icon component strictly for this file to avoid massive imports
function UsersIcon({ size = 24 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
