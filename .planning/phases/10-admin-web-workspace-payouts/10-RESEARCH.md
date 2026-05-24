# Phase 10: Admin Web Workspace & Payouts - Research

## 1. Domain Investigation & Core Architecture

To implement Phase 10 successfully, we must fully understand and synchronize the frontend schemas with the actual PostgreSQL schema. Below is a comprehensive audit of the database tables and columns we must target.

### Database Tables and Columns

1. **`public.classes`**
   - `id` (UUID, primary key)
   - `name` (TEXT, e.g. "3AS G1" or "English Group A")
   - `teacher_id` (UUID, foreign key referencing `public.users.id`)
   - `subject_id` (UUID, foreign key referencing `public.subjects.id`)
   - `price_per_8_sessions` (INTEGER, default 2500)
   - `teacher_pay_per_student` (INTEGER, default 1000)
   - `is_active` (BOOLEAN, default true)
   - `color` (TEXT, e.g. "blue", "emerald")

2. **`public.timetable_slots`**
   - `id` (UUID, primary key)
   - `class_id` (UUID, foreign key referencing `public.classes.id`)
   - `room_id` (UUID, foreign key referencing `public.rooms.id`)
   - `day_of_week` (INTEGER, 0 to 6, where 0=Saturday, 1=Sunday, 2=Monday, 3=Tuesday, 4=Wednesday, 5=Thursday, 6=Friday)
   - `start_time` (TIME, e.g. "10:00:00")
   - `end_time` (TIME, e.g. "12:00:00")

3. **`public.teacher_payouts`**
   - `id` (UUID, primary key)
   - `teacher_id` (UUID, foreign key referencing `public.users.id`)
   - `class_id` (UUID, foreign key referencing `public.classes.id`)
   - `student_id` (UUID, foreign key referencing `public.users.id`)
   - `subscription_id` (UUID, foreign key referencing `public.student_subscriptions.id`)
   - `amount` (INTEGER, amount settled)
   - `status` (TEXT, 'pending' | 'paid')
   - `paid_at` (TIMESTAMPTZ, nullable)
   - `paid_by` (UUID, nullable, foreign key referencing `public.users.id` representing the admin)

---

## 2. Key Findings & Resolved Mismatches

### ADMW-01: Admin Teacher Creation Flow
- **Auto-login Side-Effect**: Standard signup (`supabase.auth.signUp`) automatically signs in the new user, destroying the admin's session.
- **Bypass Solution**: We bypass this by executing the validated RPC `public.create_new_user` using the logged-in admin's client (which has superadmin/secretary JWT claim).
- **Function Signature**:
  ```sql
  public.create_new_user(
      p_phone text,
      p_pin text,
      p_full_name text,
      p_role text
  )
  ```
  The server action `createTeacher` must call `create_new_user` with the parameters: `p_phone`, `p_pin` (instead of password), `p_full_name`, and `p_role = 'teacher'`.

### ADMW-02: Class Workspace Refactoring
- Legacy codebase assumes flat `classes` fields for schedule (`day_of_week`, `start_time`, `end_time`).
- **Target Architecture**: When adding a class, we must:
  1. Insert a record into `public.classes` with `name`, `teacher_id`, `subject_id`, and default price/pay columns.
  2. For each schedule block, insert a record into `public.timetable_slots` with `class_id`, `room_id`, `day_of_week`, `start_time`, and `end_time`.
  3. We can leverage the database transaction, or use the `public.upsert_class_and_slot` RPC for single slots if desired.

### ADMW-03: Timetable Matrix
- The weekly grid displays scheduled classes by room.
- The Arabic weekday sequence MUST align with the database constraint:
  - `0` = Saturday (السبت)
  - `1` = Sunday (الأحد)
  - `2` = Monday (الإثنين)
  - `3` = Tuesday (الثلاثاء)
  - `4` = Wednesday (الأربعاء)
  - `5` = Thursday (الخميس)
  - `6` = Friday (الجمعة)

### ADMW-04: Yellow Highlighter Payout Ledger
- Mismatch between UI's legacy `is_paid_by_mother` boolean and the DB's `status` column (`'pending'` | `'paid'`).
- **Refactoring**:
  - The payout page `itc-web/src/app/admin/teacher-payouts/page.tsx` must be updated to read and filter by `status`.
  - The `markPayoutAsPaid` server action must call:
    ```typescript
    const { data, error } = await supabase
      .from('teacher_payouts')
      .update({
        status: 'paid',
        paid_at: new Date().toISOString(),
        paid_by: adminUserId // derived from admin session
      })
      .eq('id', payoutId);
    ```

---

## 3. Validation Architecture

To ensure strict compliance and prevent regressions, the following validation framework is established for Nyquist Validation:

### Core Validation Dimensions
1. **Teacher CRUD & Auth Integrity**:
   - Ensure the server action `createTeacher` calls `supabase.rpc('create_new_user', ...)` with `p_pin`.
   - Verify that adding a teacher does not log out the logged-in administrator session.
2. **Class & Timetable Integrity**:
   - Verify class creation inserts both `public.classes` and `public.timetable_slots` records.
   - Ensure the weekday indices conform to: `0` for Saturday to `6` for Friday.
3. **Payout Settling Integrity**:
   - Verify the ledger updates `status = 'paid'`, `paid_at = now()`, and `paid_by` to the current admin's UUID.
   - Ensure all rows display their student and class metadata properly.

### Verification CLI Commands
- `supabase.rpc` response status checking.
- Database query: `SELECT status, paid_at, paid_by FROM public.teacher_payouts WHERE id = $1;`

---

## RESEARCH COMPLETE
