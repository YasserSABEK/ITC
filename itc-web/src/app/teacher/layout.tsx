'use client';

import React from 'react';
import { Users, Calendar } from 'lucide-react';
import { BottomTabBar } from '@/components/layout/BottomTabBar';

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const teacherTabs = [
    { label: 'أفواجي', href: '/teacher', icon: Users },
    { label: 'البرنامج', href: '/teacher/timetable', icon: Calendar },
  ];

  return (
    <BottomTabBar
      portalTitle="بوابة الأستاذ"
      portalSubtitle="تسجيل الحضور والغياب"
      items={teacherTabs}
    >
      {children}
    </BottomTabBar>
  );
}
