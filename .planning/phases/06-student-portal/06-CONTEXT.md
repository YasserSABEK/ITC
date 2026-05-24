---
phase: "06"
name: "student-portal"
created: 2026-05-24
---

# Phase 6: student-portal — Context

## Decisions

- **Personalized Timetable View (`timetable.tsx`)**:
  - Query: Fetch all weekly timetable slots for classes in which the logged-in student is enrolled:
    ```sql
    SELECT 
      timetable_slots.day_of_week,
      timetable_slots.start_time,
      timetable_slots.end_time,
      classes.name AS class_name,
      subjects.name AS subject_name,
      rooms.name AS room_name,
      teachers.full_name AS teacher_name
    FROM public.student_classes
    JOIN public.classes ON student_classes.class_id = classes.id
    JOIN public.timetable_slots ON classes.id = timetable_slots.class_id
    JOIN public.rooms ON timetable_slots.room_id = rooms.id
    LEFT JOIN public.users teachers ON classes.teacher_id = teachers.id
    JOIN public.subjects ON classes.subject_id = subjects.id
    WHERE student_classes.student_id = :student_id AND classes.is_active = true
    ORDER BY timetable_slots.day_of_week, timetable_slots.start_time;
    ```
  - Layout & Design:
    - Days mapped from Sunday (1) to Saturday (0, 7) or day indexing as Saturday (0) to Friday (6).
    - Group slots by Day of Week with beautiful Arabic day headers (السبت, الأحد, الاثنين, الثلاثاء, الأربعاء, الخميس).
    - Each slot is rendered in a GlassCard, showing:
      - Subject Name & Class Name.
      - Room Name (e.g. "Salle 3 Longue").
      - Teacher Name.
      - Start and End time in 12-hour or 24-hour format (using Inter font to avoid tabular layout shifting).
    - If no classes enrolled: Display `EmptyState` component with localized Arabic message guiding the student to enroll at the front desk.

- **Subscriptions Dashboard (`subscriptions.tsx`)**:
  - Dual-Section Layout:
    1. **Active Subscriptions (اشتراكاتي النشطة)**:
       - Displays each active subscription (`status = 'active'`) in a GlassCard.
       - Queries:
         ```sql
         SELECT 
           student_subscriptions.id,
           student_subscriptions.sessions_remaining,
           student_subscriptions.status,
           classes.name AS class_name,
           subjects.name AS subject_name,
           teachers.full_name AS teacher_name
         FROM public.student_subscriptions
         JOIN public.classes ON student_subscriptions.class_id = classes.id
         JOIN public.subjects ON classes.subject_id = subjects.id
         LEFT JOIN public.users teachers ON classes.teacher_id = teachers.id
         WHERE student_subscriptions.student_id = :student_id AND student_subscriptions.status = 'active'
         ORDER BY student_subscriptions.created_at DESC;
         ```
       - Renders progress using the shared `<ProgressRing>` component:
         - Percentage formula: `((8 - sessions_remaining) / 8) * 100` (completed percentage).
         - Right next to the progress ring, display completed session count fraction (e.g., "الحصص المستهلكة: 5 / 8" or "المتبقية: 3 حصص").
       - Warning Banner:
         - If any subscription has `sessions_remaining <= 1`, display a prominent warning banner (using `<ErrorBanner>` or a styled warning container) in red/amber: "تنبيه: حصصك المتبقية في مادة [المادة] هي [X]. يرجى التقرب من مكتب الاستقبال لتجديد اشتراكك."
    2. **Payment History (سجل الدفع والتسديد)**:
       - Scrollable ledger of student payments below active subscriptions.
       - Query:
         ```sql
         SELECT 
           payments.id,
           payments.receipt_number,
           payments.amount,
           payments.created_at,
           classes.name AS class_name,
           subjects.name AS subject_name
         FROM public.payments
         JOIN public.classes ON payments.class_id = classes.id
         JOIN public.subjects ON classes.subject_id = subjects.id
         WHERE payments.student_id = :student_id
         ORDER BY payments.created_at DESC;
         ```
       - Renders each receipt with number (using Inter font), date formatted in Arabic locale, subject/class name, and the amount in Algerian Dinars (e.g., "4,000 دج").

## Discretion Areas

- **UI Language**: 100% Arabic interface utilizing Egyptian/North African tutoring context idioms (e.g. "جدول حصصي", "الحصص المستهلكة", "الحصص المتبقية", "سجل المدفوعات").
- **Styling**: Uses Cairo font for titles/labels, Inter font for numeric values and time slots. Accented with Royal Blue (`#2563eb`) to match the student persona layout.
- **Empty States**: If no active subscriptions or payments, display `<EmptyState>` with simple Arabic descriptions.

## Deferred Ideas

- None. Everything in Phase 6 is required for student portal launch.
