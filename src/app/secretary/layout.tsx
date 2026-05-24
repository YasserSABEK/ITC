import { Banknote, Users, Calendar, LogOut, School } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "../actions/auth";
import MobileSidebar from "../admin/components/MobileSidebar";

export default function SecretaryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-white border-l border-gray-200 flex-col hidden lg:flex fixed top-0 bottom-0 right-0 z-10 shadow-sm">
        <div className="p-6 flex items-center justify-center gap-3 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center text-secondary">
            <School size={22} strokeWidth={2} />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-foreground tracking-tight">مدرسة ITC</span>
            <span className="text-xs text-muted font-medium">الاستقبال (السكرتارية)</span>
          </div>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
          <Link href="/secretary/payments" className="flex items-center gap-3 px-4 py-3 rounded-xl bg-secondary/10 text-secondary font-semibold transition-all">
            <Banknote size={20} />
            <span>تسجيل المدفوعات</span>
          </Link>
          <Link href="/secretary/students" className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted hover:bg-gray-50 hover:text-foreground font-medium transition-all">
            <Users size={20} />
            <span>إدارة الطلاب</span>
          </Link>
          <Link href="/secretary/timetable" className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted hover:bg-gray-50 hover:text-foreground font-medium transition-all">
            <Calendar size={20} />
            <span>عرض البرنامج</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-gray-100">
          <form action={logoutAction}>
            <button className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-danger hover:bg-red-50 font-medium transition-all cursor-pointer">
              <LogOut size={20} />
              <span>تسجيل الخروج</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pr-64 min-w-0 pt-16 lg:pt-0">
        {children}
      </main>

      {/* Mobile Navbar with Hamburger Menu */}
      <MobileSidebar />
      
    </div>
  );
}
