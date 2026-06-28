# ITC School Management System - The "Make It Work" CTO Plan (v2.0)

## Graph of Thoughts (GoT) & Tree of Thoughts (ToT) System Analysis

_Authored by: Head CTO (30 YOE in Algerian Educational Management Systems)_

Before writing a single line of code, we must analyze the software architecture
against the chaotic reality of an Algerian private school front desk. Using a
Tree of Thoughts (ToT) approach, we explore four distinct operational branches.
Using a Graph of Thoughts (GoT), we synthesize these branches into robust
technical requirements that expose critical gaps in our initial "Happy Path"
plan.

### 🌳 Tree of Thoughts (ToT) Branch Exploration

**Branch A: The "Happy Path" (Initial Plan - Flawed)**

1. Admin creates Teacher & Class.
2. Secretary creates Student & logs payment (8 sessions).
3. Teacher marks attendance 8 times.
4. Admin clicks "Yellow Highlighter" to pay the teacher. _Critique:_ This
   assumes perfect data entry, infinite subscriptions, and classes that exist
   outside of space and time.

**Branch B: The Error Path (Human Mistakes)**

- _Scenario:_ The front desk is crowded. A parent pays 2500 DA, but the
  secretary accidentally types 250 DA or selects the wrong class (e.g., 3AS Math
  instead of 3AS Physics).
- _Gap 1 (CRUD Updates):_ The system currently lacks any ability to **Edit** or
  **Delete** payments, attendance logs, or user profiles. We only plotted
  **Create** and **Read**.

**Branch C: The Lifecycle Loop (Exhaustion & Renewal)**

- _Scenario:_ A student finishes their 8th session. The trigger correctly
  decrements `sessions_remaining` to 0.
- _Gap 2 (The Renewal Flow):_ Does the student disappear from the Teacher's
  class list? Do they show up in red? How does the Secretary quickly "Renew" an
  existing student without filling out the cumbersome "New Payment" modal from
  scratch? The 8-session cycle is fast (often 1 month); renewal must be a
  1-click operation.

**Branch D: The Relational Web (Timetables & Rooms)**

- _Scenario:_ A Teacher is assigned to a Class. But when does the class happen?
  Where?
- _Gap 3 (Scheduling Integrity):_ Our initial "Add Class" plan lacked
  `day_of_week`, `start_time`, `end_time`, and `room_id`. Without these, the new
  `/admin/timetable` feature will be completely empty. A Class entity _must_
  include scheduling data.

---

### 🕸️ Graph of Thoughts (GoT) Gap Synthesis

By combining these branches, we realize the system needs more than simple forms.
It needs **State Flags** and **Relational Dropdowns**.

1. **State Flags (Branch C + Branch A):** The Teacher Portal needs an ENUM state
   per student: `ACTIVE` (>0 sessions), `WARNING` (1 session left), `EXPIRED` (0
   sessions). The Secretary Portal needs a "Quick Renew" button on expired
   students.
2. **Relational Dropdowns (Branch D + Branch A):** The Secretary Payment Modal
   MUST pull active classes from Supabase. The "Add Class" Modal MUST pull
   active Teachers from Supabase. We cannot use hardcoded lists.
3. **Safety Valves (Branch B):** We need "Delete last attendance mark" (undo)
   for Teachers, and "Void Receipt" for the Secretary.

---

## 🏗️ The Step-by-Step Execution Plan (The Fix)

Here is the revised, battle-tested plan to make the system work end-to-end.

### Step 1: Foundational Entities (Admin Portal)

_Closing Gap 3: We must build the school structure before we can register
students into it._

1. **Add Teacher Workflow (`/admin/teachers`)**
   - Create `createTeacher` Server Action using `supabase.auth.admin.createUser`
     (prevents auto-login on creation).
   - Build `AddTeacherModal` client component with `full_name` and
     `phone_username`.

2. **Add Class Workspace (`/admin/classes`)**
   - Create `createClass` Server Action.
   - Build `AddClassModal`. It MUST include:
     - Teacher Dropdown (Fetched from `users` where `role=teacher`).
     - Subject & Level.
     - **Scheduling Fields:** Day of Week, Start Time, End Time.

### Step 2: The Secretary Inflow Engine (`/secretary/payments`)

_Closing Gap 2: Quick renewals and real relational data._

1. **Relational Form Data:** Update the `AddPaymentModal` (step 2) to fetch live
   Classes from Supabase, filtered by the selected student's previous
   enrollments if possible.
2. **The "New Student" Modal:** Build a dedicated `AddStudentModal` that creates
   the user profile so they can be selected in the payment flow.
3. **The Quick Renew Button:** On the Secretary dashboard, flag students with
   `sessions_remaining = 0` and add a 1-click "Renew Subscription" button that
   auto-fills their previous class details.

### Step 3: The Teacher Attendance Logic (`/teacher`)

_Closing Gap 1: State Flags and Undo._

1. **Expired State UI:** Modify the Teacher student list. If
   `sessions_remaining === 0`, highlight the student in RED. Disable the
   "Present" button, or show a warning: _"This student must visit the front
   desk."_
2. **Undo Attendance:** Add a small "Undo" button next to recent marks. It must
   delete the row in `attendance_logs` and _increment_ `sessions_remaining` via
   a reverse trigger or server action.

### Step 4: End-to-End Validation (The Fire Drill)

Once Steps 1-3 are built, we will run a mock 8-session cycle to ensure the
database triggers fire correctly:

1. Admin creates Teacher "Mr. Karim" + Class "3AS Math".
2. Secretary registers Student "Omar" + Logs 2500 DA.
3. Teacher logs in, sees Omar, clicks "Present" 8 times (simulated).
4. Verify Omar turns RED (Expired).
5. Verify Admin Payouts shows 1 pending cycle for Mr. Karim.
6. Admin clicks "Yellow Highlighter" to settle the debt.

---

_End of Analysis. Awaiting execution approval._
