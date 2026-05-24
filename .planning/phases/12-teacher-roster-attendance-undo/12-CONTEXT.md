# Phase 12: Teacher Roster & Attendance Undo - Context

**Gathered:** 2026-05-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Sync the teacher mobile tools to the `itc-web` Next.js application, allowing teachers on iPads or laptops to view their assigned weekly schedules, access interactive rosters with color-coded subscription status badges, mark student attendance, and utilize a 5-second dynamic floating Undo Toast to revert attendance logs.

</domain>

<decisions>
## Implementation Decisions

### Weekly Timetable Grid & Schedule (TEAW-01)
- Create `/teacher/timetable` as a standalone weekly calendar view.
- Filter timetable slots by `teacher_id` from the active Supabase auth session.
- Group slots by days of the week in Arabic RTL (السبت to الجمعة) and order chronologically by `start_time`.
- Renders: Class Name, Level/Group, Room name, and Time slot duration.

### Interactive Class Roster & Badges (TEAW-02)
- Roster must support Cairo Arabic typography and RTL orientation.
- Display a clean, glassmorphic card for each student in the selected class.
- Badge color mapping for `student_subscriptions.sessions_remaining`:
  - **Green (Safe)**: `> 1` sessions remaining. Display: `X حصص متبقية` (success/emerald badge).
  - **Yellow (Warning)**: `== 1` session remaining. Display: `حصة واحدة متبقية (تنبيه)` (warning/amber badge).
  - **Red (Expired/Alert)**: `== 0` sessions remaining. Display: `إنتهى الاشتراك (تنبيه)` (danger/red badge).
- Non-active subscription: If the student has no subscription records or all are completed and `sessions_remaining` is null, show a grey badge: `لا يوجد اشتراك نشط` and block attendance marking (require secretary cash entry).

### Attendance Log Action (TEAW-03)
- Tapping Present (✅) or Absent (❌) triggers a direct database INSERT into `public.attendance_logs` with columns `student_id`, `class_id`, and `status`.
- Leveraging the existing `on_attendance_taken` database trigger which automatically:
  - Decrements `sessions_remaining` in the active `student_subscriptions` record.
  - Automatically completes the subscription and spawns `teacher_payouts` if count drops to 0.

### 5-Second Undo Toast Trigger (TEAW-04)
- When attendance is taken, show a premium floating Toast notification at the bottom center of the page.
- Visual elements: Success message, 5-second countdown text/progress bar, and a clickable "تراجع" (Undo) button.
- Action: If the teacher taps "تراجع" within 5 seconds, perform a DELETE on `public.attendance_logs` for that student/class/date. The database trigger automatically handles the rollback of subscription session counts and teacher payout records.
- If the countdown reaches 0 without interaction, clear the Toast from screen.

### Claude's Discretion
- Toast design, exit micro-animations, and visual placement.
- Roster density layouts on desktop/tablet vs mobile viewports.
- The use of dynamic loading skeletons when changing between selected classes.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Requirements
- `.planning/PROJECT.md` — Brand rules and primary system rules
- `.planning/REQUIREMENTS.md` — Traceable requirements (TEAW-01, TEAW-02, TEAW-03, TEAW-04)
- `.planning/ROADMAP.md` — Milestone definitions and phase scopes

### Database Assets
- `itc-web/db_changes.sql` — Trigger function `handle_attendance_and_payouts` detailing cascading session decrements/increment rollbacks.
- `schema.sql` — Defines table layouts for `classes`, `timetable_slots`, `attendance_logs`, and `student_subscriptions`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/app/teacher/page.tsx` — Contains simple student list fetching, attendance marking, and `undoMark` logic. We will replace or heavily expand this into a highly premium dashboard.
- `src/app/teacher/layout.tsx` — Handles the frame view, top-nav, and bottom-nav navigation buttons.
- `src/utils/supabase/client.ts` — Pre-configured client-side Supabase instance.

### Established Patterns
- Client-side database actions mapping immediately to React local state updates.
- Tailwind CSS v4 class declarations for glassmorphic visual designs.

### Integration Points
- `/teacher` (Roster dashboard and marking).
- `/teacher/timetable` (Timetable calendar page).
- `src/app/teacher/layout.tsx` (Ensuring bottom navigation buttons route seamlessly).

</code_context>

<specifics>
## Specific Ideas

- The Undo Toast must handle rapid clicks (multiple students marked concurrently) safely by queuing toasts or tracking multiple undo timers simultaneously in a state provider.
- Arabic strings must match exact translations outlined in the `UI-SPEC.md` brand guidelines (e.g. `حاضر`, `غائب`, `تراجع`).

</specifics>

<deferred>
## Deferred Ideas

- Real-time client updates — Deferred to Phase 13. State will update locally on successful API calls in this phase.

</deferred>

---

*Phase: 12-teacher-roster-attendance-undo*
*Context gathered: 2026-05-24*
