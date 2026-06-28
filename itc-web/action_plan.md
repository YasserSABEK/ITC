# ITC School Management System - 100% Production-Ready Action Plan

_Based on the CTO Analysis of System Gaps handling 8-session logic, human
errors, lifecycles, and relational scheduling._

---

## 🏗️ Phase 1: Foundational Database Integrity & Base Entities

Before adding UI forms, the Supabase schema and server actions must be
rock-solid. A class without scheduling is useless. A teacher without authentic
login is a ghost.

### 1.1 Secure Teacher Onboarding (Admin Portal)

**Problem:** Normal Supabase Auth `signUp` logs the user in immediately, which
would kick the Admin out of their session. **Action Items:**

- [ ] Create `server.ts` helper leveraging `@supabase/supabase-js` with
      `service_role_key` to bypass auto-login (Admin API).
- [ ] Write `createTeacher(data)` Server Action in
      `src/app/actions/teachers.ts`.
- [ ] Build `<AddTeacherModal />` in `src/app/admin/teachers/page.tsx`. Required
      fields: Name, Phone (acts as username), Default Password.
- [ ] Wire modal to action and ensure the UI list live-updates.

### 1.2 The Relational Class Entity (Admin Portal)

**Problem:** We lack a connection between students and teachers, and there is no
timetable data. **Action Items:**

- [ ] Update Supabase `classes` table (if not already done) to ensure foreign
      key `teacher_id` exists. Add `day_of_week` (int 0-6), `start_time` (time),
      and `end_time` (time).
- [ ] Write `fetchTeachersList()` to populate dropdowns.
- [ ] Write `createClass(data)` Server Action in `src/app/actions/classes.ts`.
- [ ] Build `<AddClassModal />` in `src/app/admin/classes/page.tsx` with inputs:
      Subject, Level, Teacher Dropdown, Day, Start Time, End Time.
- [ ] Update Timeline (`/admin/timetable`) to render these real scheduled
      classes.

---

## 💰 Phase 2: Secretary Inflow & Subscription Renewal

The front desk is the lifeblood of the school. It must handle new students,
existing student payments, and quick renewals without friction.

### 2.1 The Unified Student Search & Registration

**Problem:** The Secretary needs to either select an existing student or create
a new one instantly during the payment flow. **Action Items:**

- [ ] Write `createStudent(data)` action in `src/app/actions/students.ts` (also
      using Admin Auth to prevent auto-login).
- [ ] Build `<AddStudentModal />` on `/secretary/students`.
- [ ] Integrate an "Add New Student" toggle/button directly inside the
      `<AddPaymentModal>` on `/secretary/payments` so the secretary never has to
      leave the payment screen.

### 2.2 Relational Payments

**Problem:** The payment modal currently asks the user to manually type the
class. This causes typos and breaks foreign keys. **Action Items:**

- [ ] Modify `<AddPaymentModal>` Step 2 (Class Selection): Fetch and display a
      dropdown/list of active classes from the `classes` table (fetching
      Subject, Level, and Teacher Name).

### 2.3 The "Quick Renew" Lifecycle Loop

**Problem:** When 8 sessions run out, the secretary needs to renew the student
with 1 click, not 5. **Action Items:**

- [ ] In the `/secretary/students` list, fetch `student_subscriptions`.
- [ ] If a student's `sessions_remaining === 0`, highlight them in Red/Orange.
- [ ] Add a `[ ↻ Renew Payment ]` button next to their name that auto-fills the
      `AddPaymentModal` with their previous class ID and expected amount.

---

## 👨‍🏫 Phase 3: Teacher Operations & Error Handling

Teachers use mobile phones while managing 30 students. Mistakes will happen.

### 3.1 State UI Flags (The Exhaustion Warning)

**Problem:** A teacher marks a student present, but their subscription is
expired. **Action Items:**

- [ ] On `/teacher`, when fetching the roster, explicitly read
      `sessions_remaining`.
- [ ] Logic: If `sessions_remaining > 1`, show standard UI.
- [ ] Logic: If `sessions_remaining === 1`, show a Yellow "⚠️ Last Session"
      badge.
- [ ] Logic: If `sessions_remaining === 0`, show a Red "🛑 Unpaid / Expired"
      badge and either disable the "Present" button OR allow it but log it as a
      debt for the secretary to collect.

### 3.2 The "Undo" Safety Valve

**Problem:** Teacher accidentally marks "Absent" instead of "Present" (or vice
versa). **Action Items:**

- [ ] Create `deleteAttendanceLog(logId)` Server Action in
      `src/app/actions/attendance.ts`.
- [ ] Update the Postgres trigger `handle_attendance_and_payouts` to handle
      `DELETE` operations (e.g., if an attendance row is deleted, it _adds_ 1
      back to `sessions_remaining`).
- [ ] In the Teacher UI, after marking attendance, transform the button into an
      `[ ↩ Undo ]` state for that student.

---

## 🚨 Phase 4: Admin Outflow & End-to-End Validation

The Director oversees the final cash-out and ensures the engine runs smoothly.

### 4.1 Payout Edge Cases

**Problem:** What if a class is canceled mid-cycle and the teacher must be paid
out early? **Action Items:**

- [ ] Add a visual breakdown inside the "Yellow Highlighter" vault
      (`/admin/teacher-payouts`) showing exactly _which_ 8 dates the teacher
      taught to generate that payout. (Fetch joined `attendance_logs`).

### 4.2 The "Fire Drill" Sandbox Test

**Action Items:**

- [ ] Run the complete E2E workflow on `localhost:3000`:
  1. Admin creates "Teacher Yassine" and a Math class.
  2. Secretary adds "Student Ali" via the Payment Modal and assigns him to the
     Math class with 2500 DA.
  3. Log in as Teacher Yassine. Mark Ali "Present". Undo it. Mark Present again.
  4. Iterate until Ali hits 0 sessions.
  5. Verify Ali lights up Red on the Teacher UI and Secretary UI.
  6. Admin clicks "Yellow Highlighter" to close the loop.

---

**Approval Status:** Pending. Upon confirmation, engineering commences
immediately on Phase 1.
