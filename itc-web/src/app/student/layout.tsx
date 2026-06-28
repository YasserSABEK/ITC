'use client';

import React from 'react';
import { CheckCircle2, Calendar } from 'lucide-react';
import { BottomTabBar } from '@/components/layout/BottomTabBar';

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const studentTabs = [
    { label: 'حالتي', href: '/student', icon: CheckCircle2 },
    { label: 'البرنامج', href: '/student/timetable', icon: Calendar },
  ];

  return (
    <BottomTabBar
      portalTitle="بوابة الطالب"
      portalSubtitle="تتبع الاشتراكات والبرنامج"
      items={studentTabs}
    >
      {children}
    </BottomTabBar>
  );
}
