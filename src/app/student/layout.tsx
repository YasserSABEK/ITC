import { User, Calendar, LogOut, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "../actions/auth";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      
      {/* Top Nav for Mobile First specific approach for Students */}
      <nav className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 z-50 flex items-center justify-between px-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-500">
            <User size={20} strokeWidth={2} />
          </div>
          <div>
            <h1 className="font-bold text-foreground leading-tight text-sm">بوابة الطالب</h1>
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

      {/* Mobile Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-3 pb-safe z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
         <Link href="/student" className="flex flex-col items-center gap-1 p-2 text-orange-500 font-medium">
            <CheckCircle2 size={22} />
            <span className="text-[10px]">حـالتي</span>
         </Link>
         <Link href="/student/timetable" className="flex flex-col items-center gap-1 p-2 text-muted hover:text-foreground">
            <Calendar size={22} />
            <span className="text-[10px]">البرنامج</span>
         </Link>
      </div>
      
    </div>
  );
}
