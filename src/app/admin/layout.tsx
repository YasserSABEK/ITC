import { School, Users, FileText, Calendar, LogOut, LayoutDashboard, UserCheck, Banknote, Layers, Highlighter } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "../actions/auth";
import MobileSidebar from "./components/MobileSidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-white border-l border-gray-200 flex-col hidden lg:flex fixed top-0 bottom-0 right-0 z-10 shadow-sm">
        <div className="p-6 flex items-center justify-center gap-3 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <School size={22} strokeWidth={2} />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-foreground tracking-tight">مدرسة ITC</span>
            <span className="text-xs text-muted font-medium">لوحة التحكم (المدير)</span>
          </div>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
          <Link href="/admin" className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-50 text-muted hover:text-foreground font-medium transition-all">
            <LayoutDashboard size={20} />
            <span>الرئيسية</span>
          </Link>
          <Link href="/admin/teachers" className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted hover:bg-gray-50 hover:text-foreground font-medium transition-all">
            <UserCheck size={20} />
            <span>الأساتذة</span>
          </Link>
          <Link href="/admin/students" className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted hover:bg-gray-50 hover:text-foreground font-medium transition-all">
            <Users size={20} />
            <span>الطلاب</span>
          </Link>
          <Link href="/admin/classes" className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted hover:bg-gray-50 hover:text-foreground font-medium transition-all">
            <Layers size={20} />
            <span>الأفواج</span>
          </Link>
          <Link href="/admin/payments" className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted hover:bg-gray-50 hover:text-foreground font-medium transition-all">
            <Banknote size={20} />
            <span>المدفوعات</span>
          </Link>
          <Link href="/admin/teacher-payouts" className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted hover:bg-gray-50 hover:text-foreground font-medium transition-all">
            <Highlighter size={20} />
            <span>مستحقات الأساتذة</span>
          </Link>
          <Link href="/admin/timetable" className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted hover:bg-gray-50 hover:text-foreground font-medium transition-all">
            <Calendar size={20} />
            <span>البرنامج</span>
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
