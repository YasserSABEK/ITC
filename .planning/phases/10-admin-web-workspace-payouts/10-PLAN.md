---
phase: 10
name: admin-web-workspace-payouts
wave: 1
depends_on: []
files_modified:
  - itc-web/src/app/actions/teachers.ts
  - itc-web/src/app/actions/classes.ts
  - itc-web/src/app/admin/classes/page.tsx
  - itc-web/src/app/admin/classes/components/AddClassModal.tsx
  - itc-web/src/app/admin/classes/components/EditClassModal.tsx
  - itc-web/src/app/actions/payouts.ts
  - itc-web/src/app/admin/teacher-payouts/page.tsx
autonomous: true
---

# Phase 10 Plan — Admin Web Workspace & Payouts

## Goal
Implement a cohesive Admin Web Workspace, including bypassing auto-login for secure teacher creation, class scheduling synced with physical room timetable slots, an interactive room × time weekly matrix, and the "Yellow Highlighter" teacher payout vault synced with the `public.teacher_payouts` schema.

---

## Wave 1: Teacher CRUD & Auth Sync

### Task 10-01-01: Refactor Teacher Server Actions
<task id="10-01-01">
<read_first>
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/teachers.ts`
- `/Users/yassersabek/Downloads/ITC/supabase/functions.sql`
</read_first>
<action>
1. Edit `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/teachers.ts`.
2. In `createTeacher`, change the RPC call from `create_user_by_admin` to `create_new_user` to match the database definition in `supabase/functions.sql`.
3. Use the parameters:
   - `p_phone`: `phone`
   - `p_pin`: `password` (PIN is used for authentication instead of password)
   - `p_full_name`: `fullName`
   - `p_role`: `'teacher'`
4. In `fetchTeachers`, change the select query to fetch the correct `phone` column instead of `phone_username` which does not exist in the `public.users` table:
   ```typescript
   const { data, error } = await supabase
     .from('users')
     .select('id, full_name, phone, created_at')
     .eq('role', 'teacher')
     .order('created_at', { ascending: false })
   ```
</action>
<acceptance_criteria>
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/teachers.ts` contains `supabase.rpc('create_new_user'`
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/teachers.ts` contains `phone` in `.select('id, full_name, phone, created_at')`
- Running `npm run lint` inside `itc-web` passes without errors.
</acceptance_criteria>
</task>

---

## Wave 2: Class Workspace & Timetable Matrix

### Task 10-02-01: Refactor Class CRUD & Timetable Sync Actions
<task id="10-02-01">
<read_first>
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/classes.ts`
- `/Users/yassersabek/Downloads/ITC/supabase/schema.sql`
</read_first>
<action>
1. Edit `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/classes.ts`.
2. Implement a new server action `fetchSubjects()` to fetch the list of dynamic subjects:
   ```typescript
   export async function fetchSubjects() {
     const supabase = await createClient()
     const { data, error } = await supabase.from('subjects').select('id, name').order('name')
     if (error) throw new Error(error.message)
     return data || []
   }
   ```
3. Refactor `fetchClassesWithTeacher()` to load the dynamic subjects and child timetable slots:
   ```typescript
   export async function fetchClassesWithTeacher() {
     const supabase = await createClient()
     const { data, error } = await supabase
       .from('classes')
       .select(`
         id, name, teacher_id, subject_id, price_per_8_sessions, teacher_pay_per_student, is_active, created_at, color,
         users:teacher_id ( full_name ),
         subjects:subject_id ( name ),
         timetable_slots (
           id,
           room_id,
           day_of_week,
           start_time,
           end_time,
           rooms:room_id ( name )
         )
       `)
       .order('created_at', { ascending: false })

     if (error) throw new Error(error.message)
     return data
   }
   ```
4. Refactor `createClass` and `updateClass` to:
   - Accept `subjectId` (UUID) instead of `subject` (TEXT).
   - Insert class name as `${subjectName} - ${levelGroup}` (looking up the subject name dynamically).
   - Sync the timetabled slots by inserting them into `public.timetable_slots` with proper relations.
   - For `updateClass`, delete previous slots for that class ID first, then insert new ones.
5. In `fetchClassAttendees`, change `phone_username` to `phone` in the select query.
</action>
<acceptance_criteria>
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/classes.ts` contains `export async function fetchSubjects()`
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/classes.ts` contains `timetable_slots` in the class select query.
- Running `npm run lint` inside `itc-web` passes without errors.
</acceptance_criteria>
</task>

### Task 10-02-02: Refactor Admin Class UI Components
<task id="10-02-02">
<read_first>
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/classes/page.tsx`
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/classes/components/AddClassModal.tsx`
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/classes/components/EditClassModal.tsx`
</read_first>
<action>
1. Edit `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/classes/page.tsx`:
   - Fetch the list of subjects using `const subjectsList = await fetchSubjects();`.
   - Update the mapping structure to parse the child `timetable_slots` array of each class, mapping day numbers (0-6) into the Arabized weekdays.
   - Pass `subjects={subjectsList}` to both `<AddClassModal />` and `<EditClassModal />`.
2. Edit `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/classes/components/AddClassModal.tsx` and `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/classes/components/EditClassModal.tsx`:
   - Accept the `subjects` array prop.
   - Replace the hardcoded `<select>` options with a dynamic loop over `subjects`.
   - Use standard translation mapper to translate standard subject names:
     ```typescript
     const subjectNameMap: Record<string, string> = {
       "English": "اللغة الإنجليزية",
       "French": "اللغة الفرنسية",
       "Mathematics": "الرياضيات",
       "Physics": "الفيزياء",
       "Science": "العلوم الطبيعية",
       "Arabic": "اللغة العربية",
       "Soroban": "السوروبان"
     };
     ```
</action>
<acceptance_criteria>
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/classes/page.tsx` calls `fetchSubjects()`
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/classes/components/AddClassModal.tsx` renders subjects using a `.map` loop.
- Running `npm run build` inside `itc-web` compiles without any TypeScript or bundling errors.
</acceptance_criteria>
</task>

---

## Wave 3: Payout Vault & Yellow Highlighter Toggle

### Task 10-03-01: Update Payout Actions & Ledger UI
<task id="10-03-01">
<read_first>
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/payouts.ts`
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/teacher-payouts/page.tsx`
</read_first>
<action>
1. Edit `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/payouts.ts`:
   - Refactor `fetchPendingPayouts` to fetch all payouts using PostgREST's relationship nesting instead of manual client-side loops:
     ```typescript
     export async function fetchPendingPayouts() {
       const supabase = await createClient()
       const { data, error } = await supabase
         .from('teacher_payouts')
         .select(`
           id,
           amount,
           status,
           created_at,
           paid_at,
           teacher:teacher_id ( full_name ),
           student:student_id ( full_name ),
           classes:class_id ( name, subjects:subject_id ( name ) )
         `)
         .order('created_at', { ascending: false })

       if (error) throw new Error(error.message)
       return data || []
     }
     ```
   - Refactor `highlightPayoutPaid` to update `status: 'paid'`, setting `paid_at: new Date().toISOString()`, and `paid_by` to the current admin's user ID.
2. Edit `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/teacher-payouts/page.tsx`:
   - Replace the legacy manual loops with a single optimized server-action fetch or clean client query.
   - Match `status === 'paid'` instead of `is_paid_by_mother` to drive the Yellow Highlighter toggle.
   - Use `created_at` to format the cycle completed date.
</action>
<acceptance_criteria>
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/payouts.ts` filters by `status` or updates `status: 'paid'`
- `/Users/yassersabek/Downloads/ITC/itc-web/src/app/admin/teacher-payouts/page.tsx` contains `payout.status === 'paid'`
- Running `npm run build` succeeds completely.
</acceptance_criteria>
</task>

---

## Verification Criteria

### Automated Build & Lint Check
- `npm run lint` must return 0 exits.
- `npm run build` must build the Next.js bundle successfully.

### Manual Verification Path
1. Create a Teacher account:
   - Check that the administrator session remains active and the teacher is present in `/admin/teachers`.
2. Create and Schedule a Class:
   - Go to `/admin/classes` and add a class.
   - Verify schedule slots are correctly written to the database under `public.timetable_slots`.
3. Verify Timetable Rendering:
   - Check that `/admin/timetable` displays the added slots mapped to the right day grid.
4. Settle Teacher Payouts:
   - Click the "تسديد" (payout) button in the payout vault.
   - Verify the state flips to "مُسدّد" (paid) and the database records `status = 'paid'`, `paid_by`, and `paid_at`.

---

## Must Haves (Success Criteria)
- [x] Full bypass of standard auth auto-login for teacher accounts.
- [x] Dynamic subject select and timetable scheduling synced with the Postgres schema.
- [x] Arabic Cairo fonts and days list aligned across the timetable and classes grid.
- [x] Payout vault tracking and mutating `status` column rather than legacy field names.
