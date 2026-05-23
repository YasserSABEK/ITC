# Phase 1: Backend & DB Schema (Supabase) - Context

**Gathered:** 2026-05-23
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers the complete, production-ready PostgreSQL database schema in Supabase. It includes table setup, constraints, RLS policies, custom auth RPCs (for Phone + PIN validation), and automated triggers that manage the 8-session burn-down and teacher payouts.

</domain>

<decisions>
## Implementation Decisions

### 1. Database Table Structure
- **Table Naming**: We use lowercase plural names for all tables:
  - `users`: Maps app users with fields `id`, `phone_number` (unique), `pin_code` (hashed), `role` (admin, secretary, teacher, student), `full_name`, `created_at`.
  - `classes`: School courses/classes with `id`, `name`, `teacher_id` (fk users), `level`, `price_per_8_sessions`, `teacher_pay_rate`, `created_at`.
  - `rooms`: Classrooms with `id`, `name`, `capacity`.
  - `schedules`: Class timetable slots with `id`, `class_id` (fk classes), `room_id` (fk rooms), `day_of_week` (integer 0-6 or string), `start_time`, `end_time`.
  - `student_subscriptions`: Subscriptions mapping student to a class with `id`, `student_id` (fk users), `class_id` (fk classes), `price_paid`, `sessions_remaining` (initially 8), `status` (active, completed), `created_at`.
  - `attendance_logs`: Logs student attendance for a class on a date with `id`, `student_id` (fk users), `class_id` (fk classes), `date` (date), `marked_by` (fk users), `created_at`.
  - `teacher_payouts`: Logs payouts owed/paid to teachers with `id`, `teacher_id` (fk users), `class_id` (fk classes), `attendance_log_id` (fk attendance_logs, deleted cascade), `amount`, `status` (pending, paid), `paid_at`, `created_at`.

### 2. PIN + Phone Authentication
- **Bypassing standard Supabase SMS Auth**: Because SMS gateways are expensive and complex in Algeria, we implement a custom credentials check. We will query a public/RPC function `login_user_with_pin(p_phone text, p_pin text)` that returns a custom session payload or JWT, or validates the credentials safely.
- **PIN Hashing**: PIN codes will be stored hashed (e.g. using crypt extension in Postgres) to ensure security.

### 3. Burn-down and Payout Trigger Logic
- **On Attendance Insert**:
  - Find the oldest active `student_subscriptions` for the matching `student_id` and `class_id` where `sessions_remaining > 0`.
  - Decrement `sessions_remaining` by 1.
  - If `sessions_remaining` becomes 0, change `status` to 'completed'.
  - Create a new row in `teacher_payouts` with the teacher's `teacher_pay_rate` from the `classes` table, status set to 'pending'.
- **On Attendance Delete (Undo)**:
  - Find the subscription associated with the attendance log (the one that was decremented or the most recently modified subscription for that class/student).
  - Increment `sessions_remaining` by 1 and revert `status` to 'active' if it was completed.
  - Delete the corresponding row in `teacher_payouts` where status is 'pending'. If the payout is already marked as 'paid', raise an exception to prevent deleting verified payouts.

### 4. Admin User Creation RPC
- We will write a secure PostgreSQL RPC `create_user_by_admin(p_phone text, p_pin text, p_role text, p_name text)` that inserts directly into our `users` table. This allows secretaries and admins to register new students and teachers without needing standard email/auth flows.

### Claude's Discretion
- Database constraints and indexes: Indexed columns for phone numbers and foreign keys to ensure sub-millisecond query execution.
- Hashing method: Use the Postgres `pgcrypto` extension (`crypt`) for hashing PIN codes.

</decisions>

<canonical_refs>
## Canonical References

No external specs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None (greenfield rebuild from scratch).

### Established Patterns
- We will emulate the robust database trigger and payout logic from the previous iteration.

</code_context>

<specifics>
## Specific Ideas
- The system must handle cases where a student has multiple active subscriptions (e.g., student takes two different classes, or bought 16 sessions upfront which equals two 8-session rows). The trigger must correctly target the matching `class_id` and pick the oldest active row.

</specifics>

<deferred>
## Deferred Ideas
- None — this context covers database layout only.

</deferred>

---

*Phase: 01-backend-db-schema-supabase*
*Context gathered: 2026-05-23*
