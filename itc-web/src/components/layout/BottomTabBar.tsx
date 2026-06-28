'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, ShieldCheck } from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';

type TabItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ size: number; className?: string }>;
};

type BottomTabBarProps = {
  portalTitle: string;
  portalSubtitle: string;
  items: TabItem[];
  children: React.ReactNode;
};

export function BottomTabBar({ portalTitle, portalSubtitle, items, children }: BottomTabBarProps) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col min-h-screen bg-[#020617] text-slate-100 font-sans select-none">
      {/* Premium Sticky Top Header */}
      <header className="sticky top-0 z-40 w-full bg-[#020617]/80 backdrop-blur-xl border-b border-slate-800/80 px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shadow-lg shadow-amber-500/5">
            <ShieldCheck className="w-5 h-5 text-amber-500" />
          </div>
          <div className="flex flex-col text-right">
            <span className="font-bold text-slate-100 text-sm tracking-wide">{portalTitle}</span>
            <span className="text-[10px] text-slate-400 font-medium">{portalSubtitle}</span>
          </div>
        </div>

        {/* Glassmorphic Logout Button */}
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex items-center justify-center p-2 rounded-xl bg-slate-900/60 border border-slate-800 hover:bg-rose-500/10 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 transition-all duration-200 cursor-pointer active:scale-95"
            title="تسجيل الخروج"
          >
            <LogOut size={18} />
          </button>
        </form>
      </header>

      {/* Main Page Area */}
      <main className="flex-1 pb-28 min-h-[calc(100vh-70px)]">
        {/* Dynamic Glowing Accents */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-blue-500/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-20 right-10 w-80 h-80 rounded-full bg-amber-500/5 blur-[120px] pointer-events-none" />
        
        <div className="relative z-10">
          {/* Custom style overrides for legacy white templates in children */}
          <style dangerouslySetInnerHTML={{ __html: `
            .glass-card {
              background: rgba(15, 23, 42, 0.45) !important;
              backdrop-filter: blur(12px) !important;
              -webkit-backdrop-filter: blur(12px) !important;
              border: 1px solid rgba(51, 65, 85, 0.4) !important;
              border-radius: 1.5rem !important;
            }
            .glass-card:hover {
              border-color: rgba(245, 158, 11, 0.3) !important;
            }
            input, select, textarea {
              color: #f1f5f9 !important;
              background-color: #090d1f !important;
              border-color: #1e293b !important;
            }
            input:focus, select:focus, textarea:focus {
              border-color: #f59e0b !important;
              box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.2) !important;
            }
            
            /* Theme overrides to force legacy white templates to glassmorphic dark-slate */
            .portal-content-wrapper .bg-white {
              background-color: rgba(15, 23, 42, 0.45) !important;
              backdrop-filter: blur(12px) !important;
              -webkit-backdrop-filter: blur(12px) !important;
              border-color: rgba(51, 65, 85, 0.4) !important;
              box-shadow: none !important;
            }
            .portal-content-wrapper .text-foreground {
              color: #e2e8f0 !important;
            }
            .portal-content-wrapper .border-gray-200,
            .portal-content-wrapper .border-gray-100 {
              border-color: rgba(51, 65, 85, 0.4) !important;
            }
            .portal-content-wrapper .text-muted {
              color: #94a3b8 !important;
            }
            .portal-content-wrapper .bg-gray-50 {
              background-color: rgba(2, 6, 23, 0.5) !important;
            }
            .portal-content-wrapper .bg-gray-50\\/50 {
              background-color: rgba(2, 6, 23, 0.4) !important;
            }
            .portal-content-wrapper .text-gray-900,
            .portal-content-wrapper .text-slate-900 {
              color: #f1f5f9 !important;
            }
            .portal-content-wrapper table {
              background-color: transparent !important;
            }
            .portal-content-wrapper th {
              background-color: rgba(2, 6, 23, 0.6) !important;
              color: #cbd5e1 !important;
              border-color: rgba(51, 65, 85, 0.4) !important;
            }
            .portal-content-wrapper td {
              border-color: rgba(51, 65, 85, 0.2) !important;
            }
            .portal-content-wrapper tr:hover {
              background-color: rgba(15, 23, 42, 0.3) !important;
            }
          ` }} />
            
          {/* Page Content */}
          <div className="max-w-5xl mx-auto px-4 py-6">
            {/* Rendered View */}
            <div className="text-right" style={{ direction: 'rtl' }}>
              {/* Fix any white background layout containers from child pages */}
              <div className="portal-content-wrapper">
                <div className="animate-in fade-in duration-200">
                  {children}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Premium Glassmorphic Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#020617]/85 backdrop-blur-xl border-t border-slate-800/80 px-2 py-2 flex items-center justify-around shadow-2xl">
        <div className="w-full max-w-lg mx-auto flex items-center justify-around gap-1">
          {items.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
            const Icon = item.icon;
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1.5 py-1 px-3.5 rounded-2xl transition-all duration-200 cursor-pointer active:scale-95 group ${
                  isActive
                    ? 'text-amber-500 bg-amber-500/5 font-extrabold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30 font-medium'
                }`}
              >
                <div className={`p-1 rounded-xl transition-all duration-200 ${
                  isActive ? 'scale-110' : 'group-hover:scale-105'
                }`}>
                  <Icon size={20} className={isActive ? 'stroke-[2.5px]' : 'stroke-[1.8px] opacity-80'} />
                </div>
                <span className="text-[10px] sm:text-xs tracking-wide leading-none">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
