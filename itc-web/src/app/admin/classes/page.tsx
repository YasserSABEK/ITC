import { School, Search, Layers, UserCheck, ChevronDown, BookOpen } from "lucide-react";
import { fetchClassesWithTeacher, fetchRooms, fetchSubjects } from "@/app/actions/classes";
import { fetchTeachers } from "@/app/actions/teachers";
import AddClassModal from "./components/AddClassModal";
import EditClassModal from "./components/EditClassModal";
import ClassAttendeesModal from "./components/ClassAttendeesModal";

// Helper function to format time
function formatTime(timeString: string | null) {
  if (!timeString) return '';
  return timeString.substring(0, 5); // "14:30:00" -> "14:30"
}

const daysList = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

export const revalidate = 0;

export default async function AdminClassesPage() {
  const classes = await fetchClassesWithTeacher();
  const teachersList = await fetchTeachers();
  const roomsList = await fetchRooms();
  const subjectsList = await fetchSubjects();
  
  // Group the flat classes array into the structured Accordion format
  const groups: Record<string, any> = {};

  classes?.forEach(cls => {
    const key = `${cls.subject}-${cls.level_group}`;
    if (!groups[key]) {
      groups[key] = {
        subject: cls.subject,
        level: cls.level_group,
        color: "text-blue-600 bg-blue-100 border-blue-200", // We could randomize or hash this
        count: 0,
        classes: []
      };
    }
    groups[key].count += 1;
    groups[key].classes.push({
      id: cls.id,
      name: `${cls.subject} - ${cls.level_group}`,
      subject: cls.subject,
      level_group: cls.level_group,
      teacher: (cls.users as any)?.full_name || 'غير محدد',
      teacher_id: cls.teacher_id,
      room: (cls.rooms as any)?.name || 'قاعة غير محددة',
      room_id: cls.room_id,
      day_of_week: cls.day_of_week,
      start_time: cls.start_time,
      end_time: cls.end_time,
      studentCount: 0, // Would need a join query to get true count
      schedules: cls.schedules && cls.schedules.length > 0 
        ? cls.schedules.map((s: any) => `${daysList[s.dayOfWeek] || 'بدون يوم'} ${formatTime(s.startTime)} - ${formatTime(s.endTime)}`)
        : [`${daysList[cls.day_of_week] || 'بدون يوم'} ${formatTime(cls.start_time)} - ${formatTime(cls.end_time)}`]
    });
  });

  const groupedClasses = Object.values(groups);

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
        <AddClassModal teachers={teachersList} rooms={roomsList} subjects={subjectsList} />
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
               {group.classes.map((cls: any) => (
                 <div key={cls.id} className="bg-white border border-gray-100 rounded-xl p-3 sm:p-4 hover:border-primary/40 transition-colors shadow-sm group cursor-pointer relative overflow-hidden">
                    <div className={`absolute top-0 right-0 w-1 h-full ${group.color.split(' ')[0].replace('text-', 'bg-')}`}></div>
                    
                    <div className="pl-1 pr-2">
                      <div className="flex justify-between items-start mb-3">
                         <div className="flex flex-col gap-1">
                           <span className="font-bold text-foreground text-base sm:text-lg">{cls.name}</span>
                         </div>
                         <div className="flex items-center gap-2">
                           <ClassAttendeesModal classId={cls.id} className={cls.name} />
                           <EditClassModal 
                             cls={cls} 
                             teachers={teachersList} 
                             rooms={roomsList} 
                             subjects={subjectsList}
                           />
                         </div>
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
                           <div className="flex flex-col gap-1 items-end text-[10px] font-bold text-primary tracking-wide">
                             {cls.schedules.map((s: string, idx: number) => (
                               <span key={idx} className="bg-primary/5 px-2 py-0.5 rounded border border-primary/10">{s}</span>
                             ))}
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
