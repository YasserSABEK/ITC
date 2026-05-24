# Phase 6: Student Portal - Research

**Date:** 2026-05-24
**Status:** Completed

---

## 1. Database Schema & RLS Policies for Students

Under our database schema, students have access only to their own rows, enforced via Supabase Row Level Security (RLS) policies. This ensures complete privacy and isolation.

### Relevant Tables and Queries

#### `public.student_classes` (Student Enrollments)
- Columns: `student_id` (UUID), `class_id` (UUID), `enrolled_at` (TIMESTAMPTZ)
- RLS Policy: `student_classes` has a policy allowing users to read records where `student_id = auth.uid()`.

#### `public.student_subscriptions` (Subscription Tracker)
- Columns: `id` (UUID), `student_id` (UUID), `class_id` (UUID), `sessions_remaining` (INT), `status` (TEXT), `created_at` (TIMESTAMPTZ)
- RLS Policy: Enables select for students where `student_id = auth.uid()`.

#### `public.payments` (Receipt Ledger)
- Columns: `id` (UUID), `receipt_number` (INT, autoincrement), `student_id` (UUID), `class_id` (UUID), `subscription_id` (UUID), `amount` (INT), `created_at` (TIMESTAMPTZ)
- RLS Policy: Enables select for students where `student_id = auth.uid()`.

#### `public.timetable_slots` (Weekly Schedule)
- Columns: `id` (UUID), `class_id` (UUID), `room_id` (UUID), `day_of_week` (INT), `start_time` (TIME), `end_time` (TIME)
- RLS Policy: Timetable slots are read-only for authenticated users, which includes students.

---

## 2. Technical Query Implementations

### Timetable Query
To build a day-by-day weekly timetable for the student:
```typescript
const { data, error } = await supabaseClient
  .from('student_classes')
  .select(`
    class:classes (
      id,
      name,
      subject:subjects ( name ),
      teacher:users ( full_name ),
      timetable_slots (
        day_of_week,
        start_time,
        end_time,
        room:rooms ( name )
      )
    )
  `)
  .eq('student_id', studentId);
```
Since `student_classes` junction matches student enrollments, we can fetch the nested timetable slots and group them by day in JavaScript:
```typescript
interface TimetableSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  className: string;
  subjectName: string;
  roomName: string;
  teacherName: string;
}
```

### Subscriptions & Remaining Credits Query
To fetch active subscriptions with sessions remaining:
```typescript
const { data, error } = await supabaseClient
  .from('student_subscriptions')
  .select(`
    id,
    sessions_remaining,
    status,
    class:classes (
      name,
      subject:subjects ( name ),
      teacher:users ( full_name )
    )
  `)
  .eq('student_id', studentId)
  .eq('status', 'active')
  .order('created_at', { ascending: false });
```

### Payment History Query
To fetch all past payments:
```typescript
const { data, error } = await supabaseClient
  .from('payments')
  .select(`
    id,
    receipt_number,
    amount,
    created_at,
    class:classes (
      name,
      subject:subjects ( name )
    )
  `)
  .eq('student_id', studentId)
  .order('created_at', { ascending: false });
```

---

## 3. UI and RTL Architecture

- **Visual Style**:
  - Background: Slate-50 (`#f8fafc`) for light-mode default, Slate-950 (`#020617`) for dark-mode.
  - Active Portal Accent: Royal Blue (`#2563eb`).
  - Cards: Pure white with thin Slate-100 borders and subtle shadow.
- **RTL & Fonts**:
  - Automatically handles RTL layout wrapping.
  - Headers and titles use `font-cairoBold`.
  - Body and labels use `font-cairo`.
  - Numeric values, time slots, and receipt numbers use `font-inter` to ensure clean layout scaling and avoid distortion.
- **Shared Components Reused**:
  - `<ProgressRing>`: Renders completed session count as a circular percentage.
  - `<ErrorBanner>` / Alert container: Renders warning text in Arabic when sessions remaining ≤ 1.
  - `<EmptyState>`: Displayed when student is not enrolled in any classes or has no payments recorded.
