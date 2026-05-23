---
phase: "04"
name: "secretary-portal"
created: 2026-05-23
---

# Phase 4: secretary-portal — Context

## Decisions

- **Flow for Student Directory & Search (`students.tsx`)**:
  - Live filtering: local search field filtering students as they type. Real-time filtering by name or phone using React Query and Supabase's `ilike` and `or` filters.
  - Student Registration: Open form inside `BottomSheet` component. Generates a random 6-digit PIN code. Calls `create_new_user` RPC with `role: 'student'`.
  - Phone validation: Algerian phone number format starting with `0` (exactly 10 digits), validated via `normalizeAlgerianPhone` from `src/lib/utils`.
  - Enrollment: Inside Student Details, a form to enroll students in any active class (select dropdown) by inserting into `student_classes` junction table.

- **Flow for Payments Ledger (`payments.tsx`)**:
  - Cash payment recording: Select student (searchable dropdown) -> select class (filter to classes student is enrolled in) -> input amount (default to class price per 8 sessions).
  - Database Insertion sequence:
    1. Insert row into `student_subscriptions` (generates `subscription_id` with 8 sessions).
    2. Insert row into `payments` using that `subscription_id` and recording `processed_by` (active user ID from session) and `amount`.
  - Daily Cash Ledger: Show list of today's payments using `.gte('created_at', today)`. Fetch running daily total dynamically.
  - WhatsApp share formatting (Arabic & RTL friendly):
    `سند قبض رقم: [رقم السند]\nالطالب: [اسم الطالب]\nالمادة/الفوج: [المادة]\nالمبلغ: [المبلغ] دج\nالتاريخ: [التاريخ]\nشكراً لكم على ثقتكم!`

- **Daily Timetable View (`subscriptions.tsx`)**:
  - Since layout registers `subscriptions` tab as "الاشتراكات" (Subscriptions), we will display a dual-view:
    1. Daily Room Timeline (horizontal list of classrooms and who is occupying them at what time) to fulfill `SECR-07`.
    2. Subscriptions management list (students who need payment, showing their remaining session counts).

## Discretion Areas

- **Receipt Design**: WhatsApp formatted message is generated via standard template text, utilizing `Linking.openURL('whatsapp://send?text=...')`.
- **RTL styling**: Consistent RTL positioning for form fields, lists, and summary cards.

## Deferred Ideas

- None.
