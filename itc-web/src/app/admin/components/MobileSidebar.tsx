"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Menu, X, School, LayoutDashboard, UserCheck, 
  Users, Layers, Highlighter, Calendar, LogOut, Banknote
} from "lucide-react";
import { logoutAction } from "../../actions/auth";

export default function MobileSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  // Close sidebar when body scrolling is locked (optional polish)
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  const navLinks = [
    { href: "/admin", icon: LayoutDashboard, label: "الرئيسية" },
    { href: "/admin/teachers", icon: UserCheck, label: "الأساتذة" },
    { href: "/admin/students", icon: Users, label: "الطلاب" },
    { href: "/admin/classes", icon: Layers, label: "الأفواج" },
    { href: "/admin/payments", icon: Banknote, label: "المدفوعات" },
    { href: "/admin/teacher-payouts", icon: Highlighter, label: "مستحقات الأساتذة" },
    { href: "/admin/timetable", icon: Calendar, label: "البرنامج" },
  ];

  return (
    <>
      {/* Top Mobile Navbar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 z-40 flex items-center justify-between px-4 shadow-sm">
        
        {/* Menu Button (Right side in RTL) */}
        <button 
          onClick={() => setIsOpen(true)} 
          className="p-2 text-muted hover:bg-gray-50 rounded-xl cursor-pointer active:scale-95 transition-all -mr-2"
        >
          <Menu size={24} />
        </button>

        {/* Logo and Name (Left side in RTL) */}
        <div className="flex items-center gap-3">
          <span className="font-bold text-foreground text-sm">مدرسة ITC</span>
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <School size={20} strokeWidth={2} />
          </div>
        </div>
        
      </div>

      {/* Screen Overlay */}
      {isOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 transition-all duration-300" 
          onClick={() => setIsOpen(false)}
        >
          {/* Drawer */}
          <div 
            className="fixed top-0 bottom-0 right-0 w-64 bg-white shadow-2xl flex flex-col transition-transform duration-300 transform translate-x-0" 
            onClick={e => e.stopPropagation()}
            dir="rtl"
          >
             {/* Drawer Header */}
             <div className="p-4 flex items-center justify-between border-b border-gray-100">
               <div className="flex flex-col">
                 <span className="font-bold text-base text-foreground">القائمة الرئيسية</span>
                 <span className="text-xs text-muted">إدارة المدرسة (لوحة التحكم)</span>
               </div>
               <button 
                 onClick={() => setIsOpen(false)} 
                 className="p-2 text-muted hover:bg-gray-100 bg-gray-50 rounded-xl cursor-pointer active:scale-95 transition-all"
               >
                 <X size={20} />
               </button>
             </div>

             {/* Navigation Links */}
             <nav className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
                {navLinks.map((link) => {
                  const isActive = pathname === link.href;
                  const Icon = link.icon;
                  return (
                    <Link 
                      key={link.href}
                      href={link.href} 
                      onClick={() => setIsOpen(false)} 
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
                        isActive 
                          ? 'bg-primary text-white shadow-md shadow-primary/20' 
                          : 'text-muted hover:bg-gray-50 hover:text-foreground'
                      }`}
                    >
                      <Icon size={20} />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
             </nav>

             {/* Logout Section */}
             <div className="p-4 border-t border-gray-100 bg-gray-50/50">
                <form action={logoutAction}>
                  <button className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-danger hover:bg-red-50 bg-white border border-red-100 font-bold transition-all cursor-pointer active:scale-95">
                    <LogOut size={20} />
                    <span>تسجيل الخروج</span>
                  </button>
                </form>
             </div>

          </div>
        </div>
      )}
    </>
  );
}
