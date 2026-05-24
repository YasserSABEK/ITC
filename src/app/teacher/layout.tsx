'use client'

import { Users, Calendar, LogOut, School } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "../actions/auth";

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isRosterActive = pathname === "/teacher";
  const isTimetableActive = pathname === "/teacher/timetable";

  return (
    <div className="flex min-h-screen bg-slate-50">
      
      {/* Top Nav for Mobile First specific approach for Teachers */}
      <nav className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 z-50 flex items-center justify-between px-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center text-success animate-pulse">
            <School size={20} strokeWidth={2} />
          </div>
          <div>
            <h1 className="font-bold text-foreground leading-tight text-sm" dir="rtl">بوابة الأستاذ</h1>
          </div>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="p-2 text-danger hover:bg-red-50 rounded-full transition-colors cursor-pointer">
            <LogOut size={20} />
          </button>
        </form>
      </nav>

      {/* Main Content */}
      <main className="flex-1 mt-16 pb-16">
        {children}
      </main>

      {/* Mobile Bottom Bar (visible always for Teachers) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-3 pb-safe z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
         <Link 
           href="/teacher" 
           className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
             isRosterActive 
               ? "text-success bg-success/5 scale-105 font-bold" 
               : "text-muted hover:text-foreground"
           }`}
         >
            <Users size={22} className={isRosterActive ? "scale-110 transition-transform" : ""} />
            <span className="text-[10px]">أفواجي</span>
         </Link>
         <Link 
           href="/teacher/timetable" 
           className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
             isTimetableActive 
               ? "text-success bg-success/5 scale-105 font-bold" 
               : "text-muted hover:text-foreground"
           }`}
         >
            <Calendar size={22} className={isTimetableActive ? "scale-110 transition-transform" : ""} />
            <span className="text-[10px]">البرنامج</span>
         </Link>
      </div>
      
    </div>
  );
}
