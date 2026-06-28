'use client';

import React from 'react';
import { Banknote, Users, Calendar } from 'lucide-react';
import { BottomTabBar } from '@/components/layout/BottomTabBar';

export default function SecretaryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const secretaryTabs = [
    { label: 'المدفوعات', href: '/secretary/payments', icon: Banknote },
    { label: 'إدارة الطلاب', href: '/secretary/students', icon: Users },
    { label: 'البرنامج', href: '/secretary/timetable', icon: Calendar },
  ];

  return (
    <BottomTabBar
      portalTitle="بوابة السكرتارية"
      portalSubtitle="إدارة القبول والمدفوعات"
      items={secretaryTabs}
    >
      {children}
    </BottomTabBar>
  );
}
