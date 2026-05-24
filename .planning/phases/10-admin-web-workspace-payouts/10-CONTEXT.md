# Phase 10: Admin Web Workspace & Payouts - Context

**Gathered:** 2026-05-24
**Status:** Ready for planning
**Source:** Planning Session

<domain>
## Phase Boundary

This phase delivers the core Admin Web Workspace (`itc-web`) features, addressing ADMW-01 through ADMW-04. It implements secure admin teacher account creation (bypassing auto-login), class creation/management synced with the `classes` and `timetable_slots` tables, an interactive room × time weekly timetable matrix, and the "Yellow Highlighter" teacher payout ledger workspace.

</domain>

<decisions>
## Implementation Decisions

### ADMW-01: Teacher CRUD Operations & Auth Bypass
- The `createTeacher` Server Action will execute the `public.create_new_user` RPC function instead of `create_user_by_admin` to match the actual database schema.
- The default PIN for teachers will be generated or mapped to a secure 6-digit PIN.
- Teachers will be queried from the `users` table where `role = 'teacher'` using the correct `phone` column instead of `phone_username`.

### ADMW-02: Class Workspace Management
- Admin workspace allows creating, editing, and deleting classes.
- Creating a class inserts a record in `public.classes` and corresponding schedule slots in `public.timetable_slots`.
- Class attributes: `name` (e.g. "Decibel 4"), `teacher_id` (foreign key to users), `subject_id` (foreign key to subjects), `price_per_8_sessions` (default 2500 DZD), `teacher_pay_per_student` (default 1000 DZD), and `color`.
- Schedule slots: multiple slots can be added, each with `day_of_week`, `start_time`, `end_time`, and `room_id`.

### ADMW-03: Timetable Matrix
- The weekly timetable grid renders slots grouped by physical rooms (6 rooms: capacity 15) across weekly time segments.
- The Arabic weekday sequence MUST align with the database schema:
  - `0` = Saturday (السبت)
  - `1` = Sunday (الأحد)
  - `2` = Monday (الإثنين)
  - `3` = Tuesday (الثلاثاء)
  - `4` = Wednesday (الأربعاء)
  - `5` = Thursday (الخميس)
  - `6` = Friday (الجمعة)

### ADMW-04: Yellow Highlighter Payout Vault
- The teacher payout vault displays pending payout cycles of 1000 DZD (not 1500 DZD, matching database default `teacher_pay_per_student` of 1000 DZD).
- It queries the `public.teacher_payouts` table, where payouts are created automatically by database triggers when a student subscription block hits 0 sessions.
- Payout state is tracked via the `status` column (`'pending'`, `'paid'`) instead of `is_paid_by_mother`.
- Highlighting a payout as paid updates `status` to `'paid'`, sets `paid_at = now()`, and `paid_by` to the current admin's user ID.

### Claude's Discretion
- Styling uses the dark-slate premium theme (`bg-slate-950` with glassmorphic cards and Cairo Arabic typography) as defined in the brand system.
- Modals use smooth animations (`animate-in fade-in zoom-in-95 duration-200`) and standard Tailwind overlays.

</decisions>

<canonical_refs>
## Canonical References

### Database Schema
- [schema.sql](file:///Users/yassersabek/Downloads/ITC/supabase/schema.sql) — Tables `classes`, `timetable_slots`, `teacher_payouts`, `users`.
- [functions.sql](file:///Users/yassersabek/Downloads/ITC/supabase/functions.sql) — RPCs `create_new_user`, `update_existing_user`, `delete_existing_user`.
- [triggers.sql](file:///Users/yassersabek/Downloads/ITC/supabase/triggers.sql) — Sync and attendance completion triggers.

### Web Actions & Components
- [teachers.ts](file:///Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/teachers.ts) — Teacher creation server actions.
- [classes.ts](file:///Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/classes.ts) — Class creation and fetching server actions.
- [payouts.ts](file:///Users/yassersabek/Downloads/ITC/itc-web/src/app/actions/payouts.ts) — Payout marking actions.

</canonical_refs>

<specifics>
## Specific Ideas

- Ensure correct alignment of `phone` column in the database with query models in `itc-web`.
- Use a cohesive glassmorphic aesthetic matching the dark mode identity of the mobile app.

</specifics>

<deferred>
## Deferred Ideas

- Advanced automated payout bank integrations (we use the manual Yellow Highlighter toggle for now).

</deferred>

---

*Phase: 10-admin-web-workspace-payouts*
*Context gathered: 2026-05-24 via Planning Session*
