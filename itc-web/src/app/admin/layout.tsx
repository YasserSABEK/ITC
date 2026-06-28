'use client';

import React from 'react';
import { LayoutDashboard, UserCheck, Users, Layers, Banknote, Highlighter, Calendar } from 'lucide-react';
import { BottomTabBar } from '@/components/layout/BottomTabBar';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const adminTabs = [
    { label: 'الرئيسية', href: '/admin', icon: LayoutDashboard },
    { label: 'الأساتذة', href: '/admin/teachers', icon: UserCheck },
    { label: 'الطلاب', href: '/admin/students', icon: Users },
    { label: 'الأفواج', href: '/admin/classes', icon: Layers },
    { label: 'المدفوعات', href: '/admin/payments', icon: Banknote },
    { label: 'المستحقات', href: '/admin/teacher-payouts', icon: Highlighter },
    { label: 'البرنامج', href: '/admin/timetable', icon: Calendar },
  ];

  return (
    <BottomTabBar
      portalTitle="لوحة التحكم (المدير)"
      portalSubtitle="إدارة مجمع ITC التعليمي"
      items={adminTabs}
    >
      {children}
    </BottomTabBar>
  );
}
