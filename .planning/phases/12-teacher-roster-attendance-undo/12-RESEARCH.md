# Phase 12 Research: Teacher Roster & Attendance Undo

**Completed:** 2026-05-24
**Status:** Complete

---

## Technical Architecture & Database Integrations

### 1. Timetable Slot Fetching & Grouping
The `public.classes` table stores flattened slot information for each group/class. To display the weekly schedule of a logged-in teacher:
1. Retrieve the authenticated user session from Supabase Client:
   ```typescript
   const { data: { user } } = await supabase.auth.getUser();
   ```
2. Query `classes` filtering by `teacher_id = user.id` and fetch room names via foreign key joins:
   ```typescript
   const { data: classes } = await supabase
     .from('classes')
     .select('id, subject, level_group, day_of_week, start_time, end_time, rooms(name)')
     .eq('teacher_id', user.id);
   ```
3. Map day numbers (0–6) to the Arabic list:
   - `6` -> السبت
   - `0` -> الأحد
   - `1` -> الإثنين
   - `2` -> الثلاثاء
   - `3` -> الأربعاء
   - `4` -> الخميس
   - `5` -> الجمعة

### 2. Relational Student Roster & Subscription Querying
To obtain student rows and active subscription session balances:
1. Query `student_enrollments` to get all students assigned to the selected class.
2. Join `public.users` to get their `full_name`.
3. Query `student_subscriptions` where `student_id = enrollment.student_id AND class_id = selectedClassId AND status = 'active'` to inspect the `sessions_remaining` balance.
4. Check if the student already has an attendance log for today:
   ```typescript
   const today = new Date().toISOString().split('T')[0];
   const { data: todayLog } = await supabase
     .from('attendance_logs')
     .select('status')
     .eq('student_id', studentId)
     .eq('class_id', classId)
     .eq('date', today)
     .maybeSingle();
   ```

### 3. Cascading Database Triggers & Side Effects
The trigger function `handle_attendance_and_payouts` in `db_changes.sql` executes automatic behaviors:
- **ON INSERT (Attendance Logged)**:
  - Selects the oldest active subscription (`status = 'active'`).
  - Decrements `sessions_remaining` by 1.
  - If `sessions_remaining` hits 0, updates the subscription `status` to `'completed'`, `completed_at` to `now()`, and inserts a payout record into `public.teacher_payouts`.
- **ON DELETE (Attendance Undone)**:
  - Restores `sessions_remaining` by adding 1.
  - Reverts status back to `'active'` and sets `completed_at = NULL` if it was completed.
  - Deletes any unpaid payout records associated with the subscription (`is_paid_by_mother = false`).

This trigger allows the client to simply execute standard single-row inserts and deletes on `attendance_logs` without managing complex balances manually.

---

## UI Components & Cairo Arabic Design Specs

### 1. Color-Coded Session Badge Mapping
Badges represent the student's remaining subscription sessions:
- **Green Badge (`sessions_remaining > 1`)**:
  - CSS: `bg-emerald-500/10 text-emerald-500 border border-emerald-500/20`
  - Arabic Text: `{n} حصص متبقية`
- **Yellow Badge (`sessions_remaining == 1`)**:
  - CSS: `bg-amber-500/10 text-amber-500 border border-amber-500/20 animate-pulse`
  - Arabic Text: `حصة واحدة متبقية (تنبيه)`
- **Red Badge (`sessions_remaining == 0`)**:
  - CSS: `bg-rose-500/10 text-rose-500 border border-rose-500/20`
  - Arabic Text: `إنتهى الاشتراك (تنبيه)`
- **Gray Badge (`sessions_remaining == null`)**:
  - CSS: `bg-slate-500/10 text-slate-400 border border-slate-500/20`
  - Arabic Text: `لا يوجد اشتراك نشط`

### 2. Multi-Timer Queued Undo Toast System
To provide a smooth 5-second undo without database latency or race conditions:
1. When a teacher marks a student as Present/Absent:
   - Perform the database insert **immediately** to avoid complex local caching that could go out of sync.
   - Show a floating Toast at the bottom containing the student's name, action taken, an animated progress bar counting down from 5s to 0s, and a "تراجع" (Undo) button.
   - Store active toast timers in a client-side state manager (or queue) so that marking multiple students creates sequential or layered toasts.
2. Clicking "تراجع" executes:
   - A direct Supabase DELETE query on `attendance_logs` matching the student, class, and date.
   - Immediate rollback of local client state (`todayStatus = null`, restore local count).
3. If the timer expires (reaches 5s), dismiss the Toast and let the database state commit permanently.

---

## Common Pitfalls & Solutions

- **Offline / Stale Auth States**: If the teacher session expires or network drops, a Toast alert must be displayed indicating network failure.
- **RTL Flex Layouts**: Ensure standard RTL tailwind layout directions (`dir="rtl"`, `flex-row-reverse` for certain elements, and correct padding like `pr-` instead of `pl-` for lists).
- **Time String Parsing**: database `start_time` and `end_time` are formatted as `hh:mm:ss`. Use `.substring(0, 5)` to format to human-readable `hh:mm` instead of converting to local system timezone objects which causes timezone drifts.

---

*Phase: 12-teacher-roster-attendance-undo*
*Research completed: 2026-05-24*
