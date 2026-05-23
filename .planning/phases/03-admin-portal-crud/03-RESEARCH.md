# Phase 3: Admin Portal (CRUD) - Research

**Date:** 2026-05-23
**Status:** Completed

---

## 1. Database Schema & Relationships

Our database implements a standard relational structure. Here is the layout of the tables relevant to Phase 3 CRUD:

### `public.users` (Profiles)
- `id` (UUID, primary key referencing `auth.users.id`)
- `full_name` (TEXT)
- `phone` (TEXT, unique, formatted as local `0XXXXXXXXX`)
- `role` (TEXT, CHECK constraint: `'superadmin'`, `'secretary'`, `'teacher'`, `'student'`)
- `is_active` (BOOLEAN, defaults to `true`)

### `public.subjects`
- `id` (UUID, primary key, defaults to `gen_random_uuid()`)
- `name` (TEXT, unique) - e.g., 'English', 'Mathematics'

### `public.rooms`
- `id` (UUID, primary key, defaults to `gen_random_uuid()`)
- `name` (TEXT, unique) - e.g., 'Salle 1 Kids', 'Salle 4 Bleu'
- `capacity` (INTEGER, defaults to 15)

### `public.classes`
- `id` (UUID, primary key, defaults to `gen_random_uuid()`)
- `name` (TEXT) - e.g., 'Group A1', 'Decibel 4'
- `teacher_id` (UUID, references `public.users.id` ON DELETE SET NULL)
- `subject_id` (UUID, references `public.subjects.id` ON DELETE CASCADE)
- `price_per_8_sessions` (INTEGER, defaults to 2500, CHECK 0 to 50000)
- `teacher_pay_per_student` (INTEGER, defaults to 1000, CHECK <= `price_per_8_sessions`)
- `is_active` (BOOLEAN, defaults to `true`)

### `public.timetable_slots`
- `id` (UUID, primary key, defaults to `gen_random_uuid()`)
- `class_id` (UUID, references `public.classes.id` ON DELETE CASCADE)
- `room_id` (UUID, references `public.rooms.id` ON DELETE RESTRICT)
- `day_of_week` (INTEGER, CHECK 0 to 6) -> Saturday is 0, Sunday is 1, ..., Friday is 6.
- `start_time` (TIME, e.g. `'08:00:00'`)
- `end_time` (TIME, e.g. `'09:30:00'`)
- Constraint: `uq_room_booking` UNIQUE (`room_id`, `day_of_week`, `start_time`) prevents overlapping room bookings at the same start time.

### `public.teacher_payouts`
- `id` (UUID, primary key)
- `teacher_id` (UUID, references `public.users.id`)
- `class_id` (UUID, references `public.classes.id`)
- `student_id` (UUID, references `public.users.id`)
- `subscription_id` (UUID, references `public.student_subscriptions.id`)
- `amount` (INTEGER)
- `status` (TEXT, CHECK: `'pending'`, `'paid'`)
- `paid_at` (TIMESTAMPTZ, nullable)
- `paid_by` (UUID, references `public.users.id` ON DELETE SET NULL)

---

## 2. Row Level Security (RLS) & Permissions
Superadmins have full `ALL` access on all tables under the `public` schema. Therefore, we can perform standard SQL inserts, updates, and deletes using the Supabase client directly in the `(superadmin)` frontend app route.

For user creation and status modification, we must use the database RPC helper functions:
1. **Create User Account**: `public.create_new_user(p_phone text, p_pin text, p_full_name text, p_role text)`
   - Auto-hashes the PIN and seeds the user into `auth.users`, which triggers a sync insertion to `public.users`.
2. **Deactivate User Account**: `public.set_user_active_status(p_user_id uuid, p_is_active boolean)`
   - Used to mark accounts as inactive instead of deleting them.

---

## 3. UI/UX Specifications & Styling Reference

- **Color Scheme**: Follows the `.planning/UI-SPEC.md` dark mode styles:
  - Background: Slate-950 (`#020617`)
  - Cards: Slate-900 (`#0f172a`) with subtle Slate-800 borders.
  - Text: White and Slate-400.
  - Accents: Royal Blue (`#2563eb`), Amber/Gold (`#d97706`).
- **Typography**:
  - `Cairo` font for Arabic titles and labels (`font-cairoBold` for headings, `font-cairo` for body).
  - Numbers and schedule slots must use `font-inter` to avoid number rendering bugs in Arabic layout.
- **RTL**: Screen layout wraps everything in a View which handles RTL natively. Icons should align properly with the RTL direction (e.g. text right-aligned, search icon right-aligned).

---

## 4. Timetable Builder Design

The Master Timetable Matrix will display Room Name on the Y-Axis (rows) and Time Slots on the X-Axis (columns).
- Days of Week: Saturday to Thursday (Friday is omitted as it is the weekend).
- Time Slots: 08:00 to 20:00 (divided into standard blocks: 08:00-09:30, 09:30-11:00, 11:00-12:30, 12:30-14:00, 14:00-15:30, 15:30-17:00, 17:00-18:30, 18:30-20:00).
- An empty slot shows a subtle dashed border and a `+` button to quick-add/schedule a class for that day, room, and time.
- A booked slot displays the class name, subject, and teacher's name in a vibrant Royal Blue card.

---

## 5. Teacher Payout Drawer & "Yellow Highlighter"

- **Ledger Query**: Fetch rows from `teacher_payouts` where `status = 'pending'`. Join classes, students, and teachers to display:
  - Teacher Name
  - Class Name
  - Student Name (the payout block is per student subscription completion)
  - Amount in DZD
- **Yellow Highlighter**:
  - A toggle switch or list layout next to each pending payout.
  - When marked paid:
    - Call `UPDATE public.teacher_payouts SET status = 'paid', paid_at = now(), paid_by = auth.uid() WHERE id = :id`.
    - Apply a bright glowing yellow border (`border-yellow-400` with subtle shadow) and display a gold ribbon badge.
    - Paid payout rows must disable all actions to lock them.
