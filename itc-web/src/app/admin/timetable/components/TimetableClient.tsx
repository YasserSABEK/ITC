'use client'

import { useState, useMemo } from 'react';
import { Clock, MapPin, Search } from "lucide-react";

type ClassData = {
  id: string;
  subject: string;
  level_group: string;
  day_of_week: number;
  start_time: string | null;
  end_time: string | null;
  schedules?: any[];
  users: any;
  rooms: any;
}

const daysList = [
  { id: 6, name: "السبت" },
  { id: 0, name: "الأحد" },
  { id: 1, name: "الإثنين" },
  { id: 2, name: "الثلاثاء" },
  { id: 3, name: "الأربعاء" },
  { id: 4, name: "الخميس" },
  { id: 5, name: "الجمعة" },
];

function formatTime(t: string | null) {
  if (!t) return '';
  return t.substring(0, 5);
}

export default function TimetableClient({ classes }: { classes: ClassData[] }) {
  const [currentDay, setCurrentDay] = useState<number>(new Date().getDay());
  const [searchQuery, setSearchQuery] = useState("");

  const filteredSlots = useMemo(() => {
    const slots: any[] = [];
    
    classes.forEach(cls => {
      const classSchedules = cls.schedules && cls.schedules.length > 0 
        ? cls.schedules 
        : [{ dayOfWeek: cls.day_of_week, startTime: cls.start_time, endTime: cls.end_time }];
        
      classSchedules.forEach((sch: any) => {
        if (sch.dayOfWeek === currentDay) {
          if (!searchQuery) {
            slots.push({ ...cls, scheduleStart: sch.startTime, scheduleEnd: sch.endTime });
          } else {
            const query = searchQuery.toLowerCase();
            const roomName = (cls.rooms as any)?.name?.toLowerCase() || '';
            const subject = cls.subject?.toLowerCase() || '';
            const teacher = (cls.users as any)?.full_name?.toLowerCase() || '';
            
            if (roomName.includes(query) || subject.includes(query) || teacher.includes(query)) {
              slots.push({ ...cls, scheduleStart: sch.startTime, scheduleEnd: sch.endTime });
            }
          }
        }
      });
    });
    
    return slots;
  }, [classes, currentDay, searchQuery]);

  // Group by start_time
  const timelineDict: Record<string, any[]> = {};
  
  filteredSlots.forEach(slot => {
    const time = slot.scheduleStart ? slot.scheduleStart.substring(0, 5) : "00:00";
    if (!timelineDict[time]) timelineDict[time] = [];
    
    // Assign a unified color based on subject length to get some variety
    const colors = [
      'bg-blue-50 border-blue-200 text-blue-700',
      'bg-green-50 border-green-200 text-green-700',
      'bg-purple-50 border-purple-200 text-purple-700',
      'bg-orange-50 border-orange-200 text-orange-700',
      'bg-indigo-50 border-indigo-200 text-indigo-700',
    ];
    const colorIndex = (slot.subject.length + (slot.level_group.length || 0)) % colors.length;
    
    timelineDict[time].push({
      id: slot.id + '-' + time, // Ensure unique key for slots
      name: `${slot.subject} - ${slot.level_group}`,
      teacher: (slot.users as any)?.full_name || 'غير محدد',
      room: (slot.rooms as any)?.name || 'قاعة غير محددة',
      color: colors[colorIndex],
      timeRange: `${formatTime(slot.scheduleStart)} - ${formatTime(slot.scheduleEnd)}`
    });
  });

  const sortedTimes = Object.keys(timelineDict).sort();
  
  const timelineData = sortedTimes.map(time => {
    const [hour, minute] = time.split(':');
    const hourInt = parseInt(hour, 10);
    const meridiem = hourInt >= 12 ? "م" : "ص";
    const displayHour = hourInt % 12 || 12;
    const displayTime = `${displayHour.toString().padStart(2, '0')}:${minute}`;

    const endTimeStr = timelineDict[time][0]?.timeRange?.split(' - ')[1] || '';
    let endMeridiem = '';
    let endDisplayTime = '';
    if (endTimeStr) {
      const [endHour, endMinute] = endTimeStr.split(':');
      const endHourInt = parseInt(endHour, 10);
      endMeridiem = endHourInt >= 12 ? "م" : "ص";
      const displayEndHour = endHourInt % 12 || 12;
      endDisplayTime = `${displayEndHour.toString().padStart(2, '0')}:${endMinute}`;
    }

    return {
      time: displayTime,
      meridiem,
      endTime: endDisplayTime,
      endMeridiem,
      classes: timelineDict[time]
    };
  });

  const currentDayName = daysList.find(d => d.id === currentDay)?.name || "";

  return (
    <>
      {/* Horizontal Scrollable Days Selector */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide py-2 w-full">
        {daysList.map((day) => (
          <button 
            key={day.id}
            onClick={() => setCurrentDay(day.id)}
            className={`flex-shrink-0 px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl font-bold text-sm transition-all ${
              day.id === currentDay 
                ? "bg-primary text-white shadow-md shadow-primary/20" 
                : "bg-white text-muted border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {day.name}
          </button>
        ))}
      </div>

      {/* Vertical Timeline View */}
      <div className="mt-4 sm:mt-6 bg-white border border-gray-100 rounded-2xl p-4 sm:p-6 shadow-sm w-full">
        
        <div className="flex justify-between items-end mb-6 border-b border-gray-50 pb-4">
           <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
              <Clock size={18} className="text-secondary" />
              حصص {currentDayName}
           </h2>
           <div className="relative w-40 sm:w-64">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-muted">
                <Search size={16} />
              </div>
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث..."
                className="w-full h-10 bg-gray-50/50 border border-gray-200 rounded-lg pr-9 pl-3 text-sm focus:outline-none focus:border-primary transition-all"
                dir="rtl"
              />
           </div>
        </div>

        <div className="flex flex-col gap-6 relative before:absolute before:inset-y-0 before:right-11 before:w-[2px] before:bg-gray-100 pb-2">
          
          {timelineData.length === 0 ? (
             <div className="flex flex-col items-center justify-center py-12 text-muted bg-gray-50/50 rounded-2xl border border-gray-100 border-dashed mr-14">
                <MapPin size={32} className="opacity-20 mb-3" />
                <p className="font-bold text-foreground text-sm">لا توجد حصص مبرمجة</p>
                <p className="text-xs">لا يوجد أي فوج دراسي في هذا اليوم.</p>
             </div>
          ) : (
            timelineData.map((slot, index) => (
              <div key={index} className="flex gap-4 sm:gap-6 relative z-10 w-full">
                 {/* Time Marker (Y-Axis) */}
                 <div className="flex flex-col items-center w-20 flex-shrink-0 bg-white shadow-[0_4px_0_0_white] pb-1 z-20">
                   <span className="font-bold text-lg text-foreground tracking-widest bg-white" dir="ltr">{slot.time}</span>
                   <span className="text-xs text-muted font-bold -mt-1 bg-white px-1">{slot.meridiem}</span>
                   {slot.endTime && (
                     <>
                       <div className="w-px h-6 bg-gray-200 my-1"></div>
                       <span className="font-bold text-sm text-foreground tracking-widest bg-white opacity-75" dir="ltr">{slot.endTime}</span>
                       <span className="text-[10px] text-muted font-bold -mt-1 bg-white px-1 opacity-75">{slot.endMeridiem}</span>
                     </>
                   )}
                 </div>
                 
                 {/* Classes container for this time slot */}
                 <div className="flex-1 w-full min-w-0 pb-4 border-b border-gray-50/50 last:border-0 last:pb-0 overflow-hidden">
                   <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pb-2 sm:pb-0 w-full">
                     {slot.classes.map((cls: any) => (
                       <div key={cls.id} className={`w-full sm:w-60 flex-shrink-0 flex flex-col justify-between p-3 rounded-xl border-l-4 border-y border-r border-r-gray-100 border-y-gray-100 shadow-sm ${cls.color}`}>
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex flex-col">
                              <span className="font-bold text-base truncate pr-1">{cls.name}</span>
                              {cls.timeRange && cls.timeRange !== ' - ' && (
                                <span className="text-[11px] font-bold opacity-75 mt-0.5 tracking-wide" dir="ltr">{cls.timeRange}</span>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex flex-col gap-1 mt-2">
                            <div className="flex justify-between items-center text-xs opacity-90 font-medium px-1">
                              <span>{cls.teacher}</span>
                              <div className="flex items-center gap-1 bg-white/60 px-1.5 py-0.5 rounded text-[10px] font-bold shadow-sm text-foreground">
                                <MapPin size={10} />
                                {cls.room}
                              </div>
                            </div>
                          </div>
                       </div>
                     ))}
                   </div>
                 </div>
              </div>
            ))
          )}

        </div>
      </div>
    </>
  );
}
