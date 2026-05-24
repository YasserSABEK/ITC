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

- **Cash Payment Atomicity & RPC**:
  - Instead of sequential inserts from the client, we use a database RPC:
    `public.record_cash_payment(p_student_id uuid, p_class_id uuid, p_amount integer, p_processed_by uuid)`
  - The RPC performs the following in a single SQL transaction:
    1. Checks if there is already an active subscription for this student and class.
    2. Inserts a new row into `student_subscriptions` with `sessions_remaining = 8`, `status = 'active'`, and returns the `id` as `v_subscription_id`.
    3. Inserts a row into `payments` recording `student_id`, `class_id`, `subscription_id = v_subscription_id`, `amount`, and `processed_by`.
  - To enforce data integrity at the database layer, a partial unique index will be created:
    ```sql
    CREATE UNIQUE INDEX IF NOT EXISTS unique_active_student_class_subscription
    ON public.student_subscriptions(student_id, class_id)
    WHERE status = 'active';
    ```

- **Daily Cash Ledger (Timezone-Aware)**:
  - All payments are logged with `created_at` in UTC.
  - To display today's payments and total sum in Algeria (UTC+1), the query must specify timezone-aware boundaries:
    ```sql
    created_at >= (timezone('Africa/Algiers', now())::date AT TIME ZONE 'Africa/Algiers')
    AND created_at < ((timezone('Africa/Algiers', now())::date + 1) AT TIME ZONE 'Africa/Algiers')
    ```
  - This ensures that payments recorded late at night are summed correctly on the local Algerian day.

- **Amount Validation & Pricing**:
  - By default, the payment amount auto-populates to the class's `price_per_8_sessions`.
  - The input is editable to allow for custom discounts or custom pricing adjustments as requested by the school director, but it is bounded: `amount >= 0 AND amount <= 50000`.

- **WhatsApp Share & Fallback**:
  - The receipt layout is generated in Arabic/RTL:
    ```
    سند قبض رقم: [رقم السند]
    الطالب: [اسم الطالب]
    المادة/الفوج: [المادة]
    المبلغ: [المبلغ] دج
    التاريخ: [التاريخ]
    شكراً لكم على ثقتكم!
    ```
  - First, attempt to open the formatted text via `whatsapp://send?text=...`.
  - If WhatsApp is not installed or `Linking.canOpenURL` fails, fall back gracefully to standard sharing via React Native's `Share.share` utility.

- **Daily Timetable View (`subscriptions.tsx`)**:
  - Since layout registers `subscriptions` tab as "الاشتراكات" (Subscriptions), we will display a dual-view:
    1. Daily Room Timeline: A vertical scroll of rooms. Each room expands to show today's scheduled slots and which teacher/class is occupying them.
    2. Subscriptions Management List: Shows students whose active subscriptions are depleted (`sessions_remaining = 0`) to trigger renewals.

## Discretion Areas

- **Receipt Design**: Standard templated Arabic receipt with URL-encoded text.
- **RTL styling**: Consistent RTL positioning with Cairo typography.

## Deferred Ideas

- None.
