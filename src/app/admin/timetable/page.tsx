import { Calendar, Plus, Filter, Clock, MapPin, Search } from "lucide-react";

export default function AdminTimetablePage() {
  const days = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  const currentDay = "الثلاثاء";

  // Mock vertical timeline data
  const timelineData = [
    {
      time: "08:00",
      meridiem: "ص",
      classes: [
        { id: '1', name: 'الإنجليزية A1', teacher: 'أستاذ أحمد', room: 'قاعة 1 (Kids)', color: 'bg-primary/10 border-primary text-primary' },
        { id: '2', name: 'الفرنسية B1', teacher: 'أستاذة محمدي', room: 'قاعة 2 (Petit)', color: 'bg-secondary/10 border-secondary text-secondary' },
      ]
    },
    {
      time: "09:30",
      meridiem: "ص",
      classes: [
        { id: '3', name: 'رياضيات BAC', teacher: 'أستاذ كمال', room: 'قاعة 4 (Bleu)', color: 'bg-blue-100 border-blue-500 text-blue-700' },
      ]
    },
    {
      time: "11:00",
      meridiem: "ص",
      classes: [] // Empty slot
    },
    {
      time: "12:30",
      meridiem: "م",
      classes: [
        { id: '4', name: 'فيزياء BAC', teacher: 'أستاذ كمال', room: 'قاعة 4 (Bleu)', color: 'bg-blue-100 border-blue-500 text-blue-700' },
        { id: '5', name: 'الإنجليزية A2', teacher: 'أستاذ أحمد', room: 'قاعة 1 (Kids)', color: 'bg-primary/10 border-primary text-primary' },
      ]
    }
  ];

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 pb-24">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between mt-2 px-1">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <Calendar className="text-primary" size={24} />
            البرنامج الأسبوعي
          </h1>
          <p className="text-muted text-xs sm:text-sm border-r-2 border-primary pr-3 mt-1">
            إدارة وتتبع جدول الحصص مقسم أسبوعياً.
          </p>
        </div>
        
        <div className="flex gap-2">
          <button className="bg-white border border-gray-200 text-foreground px-4 py-2 sm:py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm active:scale-95">
            <Filter size={18} />
            <span className="hidden sm:inline">تصفية</span>
          </button>
          <button className="bg-primary text-white px-4 py-2 sm:py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all shadow-sm active:scale-95 flex-1 sm:flex-none">
            <Plus size={18} />
            اضافة حصة
          </button>
        </div>
      </header>

      {/* Horizontal Scrollable Days Selector */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide py-2 w-full">
        {days.map((day) => (
          <button 
            key={day}
            className={`flex-shrink-0 px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl font-bold text-sm transition-all ${
              day === currentDay 
                ? "bg-primary text-white shadow-md shadow-primary/20" 
                : "bg-white text-muted border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      {/* Vertical Timeline View */}
      <div className="mt-4 sm:mt-6 bg-white border border-gray-100 rounded-2xl p-4 sm:p-6 shadow-sm w-full">
        
        <div className="flex justify-between items-end mb-6 border-b border-gray-50 pb-4">
           <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
              <Clock size={18} className="text-secondary" />
              حصص {currentDay}
           </h2>
           <div className="relative w-40 sm:w-64">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-muted">
                <Search size={16} />
              </div>
              <input 
                type="text" 
                placeholder="ابحث بقاعة..."
                className="w-full h-10 bg-gray-50/50 border border-gray-200 rounded-lg pr-9 pl-3 text-sm focus:outline-none focus:border-primary transition-all"
                dir="rtl"
              />
           </div>
        </div>

        <div className="flex flex-col gap-6 relative before:absolute before:inset-y-0 before:right-11 before:w-[2px] before:bg-gray-100 pb-2">
          
          {timelineData.map((slot, index) => (
            <div key={index} className="flex gap-4 sm:gap-6 relative z-10 w-full">
               {/* Time Marker (Y-Axis) */}
               <div className="flex flex-col items-center w-20 flex-shrink-0 bg-white shadow-[0_4px_0_0_white] pb-1 z-20">
                 <span className="font-bold text-lg text-foreground tracking-widest bg-white" dir="ltr">{slot.time}</span>
                 <span className="text-xs text-muted font-bold -mt-1 bg-white px-1">{slot.meridiem}</span>
               </div>
               
               {/* Classes container for this time slot */}
               <div className="flex-1 w-full min-w-0 pb-4 border-b border-gray-50/50 last:border-0 last:pb-0 overflow-hidden">
                 
                 {slot.classes.length === 0 && (
                   <div className="w-full border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center py-4 text-muted text-sm font-medium">
                     <span className="flex items-center gap-2 opacity-50"><MapPin size={16}/> لا توجد حصص مبرمجة</span>
                   </div>
                 )}

                 {slot.classes.length > 0 && (
                    <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pb-2 sm:pb-0 w-full">
                      {slot.classes.map((cls) => (
                        <div key={cls.id} className={`w-full sm:w-60 flex-shrink-0 flex flex-col justify-between p-3 rounded-xl border-l-4 border-y border-r border-r-gray-100 border-y-gray-100 shadow-sm ${cls.color}`}>
                           <div className="flex justify-between items-start gap-2">
                             <span className="font-bold text-base truncate pr-1">{cls.name}</span>
                           </div>
                           
                           <div className="flex flex-col gap-1 mt-2">
                             <div className="flex justify-between items-center text-xs opacity-90 font-medium px-1">
                               <span>{cls.teacher}</span>
                               <div className="flex items-center gap-1 bg-white/60 px-1.5 py-0.5 rounded text-[10px] font-bold shadow-sm">
                                 <MapPin size={10} />
                                 {cls.room}
                               </div>
                             </div>
                           </div>
                        </div>
                      ))}
                    </div>
                 )}
               </div>

            </div>
          ))}

        </div>
      </div>

    </div>
  );
}
