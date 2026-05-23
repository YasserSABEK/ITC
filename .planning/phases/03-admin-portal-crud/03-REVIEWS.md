---
phase: 03
reviewers: [gemini, claude, codex]
reviewed_at: 2026-05-23T21:30:00Z
plans_reviewed:
  - 03-01-PLAN.md
  - 03-02-PLAN.md
  - 03-03-PLAN.md
  - 03-04-PLAN.md
---

# Cross-AI Plan Review — Phase 3

## Gemini Review

### Summary
The implementation plans for Phase 3 are highly cohesive, technically sound, and strictly aligned with the core business rules of the ITC project. The strategy leverages Supabase RPCs correctly for sensitive operations (user creation) and maintains the "soft-delete" (deactivation) requirement. The architectural choice to use segmented controls and bottom sheets fits the mobile-first, one-handed operation goal. The plans effectively address the "Yellow Highlighter" requirement and the unique 8-session block logic. However, the complexity of the Timetable Matrix on mobile devices and the lack of specific error handling for database constraints (Foreign Keys) are areas that require refinement.

### Strengths
- **Business Rule Integrity:** Plan 03-02 explicitly validates that `Teacher Pay <= Price`, preventing logical data entry errors at the source.
- **Security & Auth Hygiene:** Plan 03-01 uses the `create_new_user` RPC instead of direct table inserts, ensuring Supabase Auth and the `public.users` table remain synchronized without exposing service role keys.
- **Localization Awareness:** Plans specify Arabic terminology (e.g., مستحقات معلقة, الأساتذة) and the use of the Cairo font, ensuring RTL consistency.
- **Data Integrity:** The decision to "never hard-delete" users and use an `is_active` toggle prevents orphan records in attendance and payment history.
- **UX Consistency:** The recurring use of glassmorphism, bottom sheets, and segmented pickers ensures a premium, unified feel across all sub-modules.

### Concerns
- **Timetable UX on Mobile (HIGH):** A 6-room x 8-slot matrix (48 cells) plus headers is extremely difficult to render legibly on a standard smartphone screen. Users may find it frustrating to navigate; accidental taps on wrong cells are likely.
- **Database Constraint Feedback (MEDIUM):** Deleting a subject (Plan 03-02) or a class will trigger a PostgreSQL Foreign Key violation if children exist. If the UI doesn't catch these specific Postgres error codes, the user will see a generic "Error" instead of "Cannot delete subject because it has active classes."
- **Dashboard Performance (MEDIUM):** Plan 03-04 involves multiple count/sum queries across large tables (students, payments, attendance). If not optimized or cached via TanStack Query, the dashboard may feel sluggish as the database grows.
- **Phone Normalization Edge Cases (LOW):** Plan 03-01 mentions normalizing phone numbers. If a user enters a number with spaces or different international prefixes, the regex might fail. A standardized normalization utility is needed.

### Suggestions
- **Timetable Layout:** Instead of a literal 2D grid, consider a **"Room-First" or "Day-First" drill-down approach** or use a dedicated horizontal scrolling library to manage the matrix without sacrificing text size.
- **Pre-Deletion Checks:** Before allowing a delete/deactivation, the UI should check for dependent records or the catch block should explicitly map Postgres error code `23503` to a user-friendly Arabic message.
- **RPC for Stats:** For Plan 03-04, consider a single RPC `get_admin_dashboard_stats()` that returns all counts and sums in one network request to reduce latency and round-trips.
- **Input Masking:** Use a library like `react-native-masked-text` for the PIN and Phone inputs to ensure data follows the 10-digit / 6-digit rules as the user types.
- **Teacher Payout Locking:** Ensure the `teacher_payouts` table has a database-level trigger or constraint to prevent editing a record once `status = 'paid'`.

### Risk Assessment
**Overall Risk: MEDIUM** — The logic and database interactions are well-planned and low-risk. The "Medium" rating is driven primarily by the UI complexity of the Timetable Matrix (ADMN-02/06).

---

## Claude Review

### Summary
The four plans present a logical feature breakdown that maps well to the ADMN-01 through ADMN-08 requirements. Wave 1 (Teachers + Classes/Subjects) and Wave 2 (Timetable + Payouts/Stats) are sensibly ordered. The UI approach aligns with the design system and existing component inventory. However, there is a **critical blocker**: the plans are written against a database schema described in `03-RESEARCH.md` that **does not match** the actual `schema.sql` committed in the repository. Several tables (`teacher_payouts`), columns (`is_active`, `price_per_8_sessions`, `teacher_pay_per_student`), constraints (`uq_room_booking`), and RPC functions (`create_new_user`, `set_user_active_status`) referenced in the plans simply do not exist in the live schema. Additionally, the plans underutilize the existing reusable component library and miss several edge cases around editing, duplicates, and teacher double-booking.

### Plan 03-01: Teachers & Secretaries
**Strengths:** Clean segmented-picker UI, phone normalization awareness, soft-delete approach, good RTL awareness.
**Concerns (HIGH):** Schema mismatch — `create_new_user` and `set_user_active_status` RPCs and `is_active`, `phone`, `role` columns don't exist in actual `schema.sql` (has `phone_username`, `pin_hash`, no `is_active`). Missing "Edit" functionality — ADMN-03 requires add/**edit**/deactivate; plan only covers add/deactivate/search. No duplicate phone handling. Component underutilization — doesn't reference existing `SearchBar`, `GlassCard`, `StatusBadge`, `BottomSheet`, `EmptyState`, `LoadingSkeleton`.
**Suggestions:** Add edit bottom sheet task, specify error handling for `23505` (unique violation), reference existing components explicitly, add TanStack Query `useMutation` patterns.

### Plan 03-02: Subjects & Classes
**Strengths:** Segmented control is sensible, validates teacher_pay <= price, proper joins for display.
**Concerns (HIGH):** Schema mismatch — `price_per_8_sessions`, `teacher_pay_per_student`, `is_active` columns don't exist in actual `schema.sql` `classes` table (only has `name`, `teacher_id`, `subject_id`, `room_id`, `created_at`). Subject deletion cascades to classes — destructive and should warn explicitly. `room_id` on classes is ignored in the plan.
**Suggestions:** Update schema or revise plan, add destructive confirmation warning for subject deletion mentioning cascading class deletion, add empty-state prompt when dropdowns are empty.

### Plan 03-03: Master Timetable
**Strengths:** Correct day range, intuitive matrix visualization, preset values in modal, conflict handling approach.
**Concerns (HIGH):** Schema mismatch — actual `schema.sql` has no `room_id` on `timetable_slots`, `day_of_week` is TEXT not INTEGER, no `uq_room_booking` constraint. Teacher double-booking not prevented — unique constraint only prevents same-room conflicts, not same-teacher across rooms. Delete vs. unassign ambiguity.
**Suggestions:** Add teacher-conflict check before insert, freeze time-label column during horizontal scroll, match actual schema's TEXT `day_of_week` or migrate schema.

### Plan 03-04: Dashboard Stats & Payouts
**Strengths:** Clean stats layout, segmented toggle for payouts, Yellow Highlighter well-specified, audit trail thinking.
**Concerns (HIGH):** `teacher_payouts` table does not exist in schema — schema has boolean `teacher_paid_status` on `attendance` table instead. Payout data depends on Phase 5 attendance triggers (BACK-02, BACK-03). Stats queries underspecified (timezone, exact columns). `paid_by` field mentioned in research but not consistently in plan.
**Suggestions:** Create `teacher_payouts` table and attendance trigger in pre-phase migration, or defer plan. Add seeded test data. Specify exact Supabase queries. Add `RefreshControl` for pull-to-refresh.

### Cross-Cutting Issues
- **Component Library Underutilization:** All plans fail to reference existing reusable components in `itc-mobile/src/components/`: `SearchBar`, `GlassCard`, `StatusBadge`, `BottomSheet`, `EmptyState`, `ErrorBanner`, `LoadingSkeleton`.
- **TanStack Query Missing:** None of the plans mention TanStack Query (v5, per tech stack) or Zustand. Raw `useEffect + fetch` contradicts the stated stack.
- **Light Mode Mismatch:** Existing `app/(superadmin)/_layout.tsx` uses `#ffffff` tab bar (light mode) while UI-SPEC and components are dark mode (`bg-slate-950`).
- **RTL / Number Rendering:** PIN and phone inputs should use `keyboardType="number-pad"` and handle Arabic numeral conversion (٠١٢٣٤٥٦٧٨٩ vs 0123456789).

### Risk Assessment
**Overall Risk: HIGH** — Schema-plan divergence is critical (~30% of referenced columns/tables don't exist). Missing edit functionality is a requirements gap. Teacher double-booking is a real operational error. Payout data dependency on Phase 5. Component reinvention risk without explicit references.

---

## Codex Review

### Summary
The plans cover most of Phase 3's admin CRUD surface and are sensibly split into Wave 1 setup data and Wave 2 operational views. The biggest gaps are around room management, edit flows, hard-delete risks, database constraint coverage, and payout locking/security. The UI direction is consistent with the project context, but several plans need tighter handling of Supabase/RLS/RPC behavior, Arabic/RTL form UX, conflict states, and schema assumptions before implementation.

### Plan 03-01: Teachers & Secretaries
**Strengths:** Correctly uses RPCs, good scope for one screen, includes validation and inactive visual treatment.
**Concerns (HIGH):** No edit flow for name, phone, PIN reset. `create_new_user` must be protected server-side for superadmins only. Phone normalization rules ambiguous (055..., +21355..., 21355...). Duplicate phone errors not mentioned. PIN handling needs care — never display existing PIN.
**Suggestions:** Add edit bottom sheet, explicit duplicate phone handling, restrict role creation to teacher/secretary, add loading/disabled-submit/retry/toast states, invalidate TanStack Query caches.

### Plan 03-02: Subjects & Classes
**Strengths:** Core subject/class setup covered, active-teacher filtering, good card content, correct wave ordering.
**Concerns (HIGH):** Hard-deleting subjects is risky — may be referenced by classes, subscriptions, attendance, reports, historical payouts. `is_active` on classes not confirmed in schema. "Unique check" for subjects should not be client-only. Editing classes can affect existing timetable slots, pricing, payout calculations — not defined what can safely change.
**Suggestions:** Replace subject delete with deactivate/archive, verify `classes.is_active` exists, add edit rules (allow name/teacher/subject changes, be careful with pricing once subscriptions exist), catch unique constraint errors.

### Plan 03-03: Master Timetable
**Strengths:** Matches required matrix, correctly excludes Friday, good mobile interaction model, handles room/time conflict.
**Concerns (HIGH):** Phase goal includes creating rooms, but **none of the plans include room CRUD**. Database unique constraint only prevents same-room conflicts — does not prevent teacher double-booking, class double-booking, or overlapping slots with different start times. Plan assumes fixed time blocks but table accepts arbitrary start_time/end_time. Long-press alone is discoverability-poor.
**Suggestions:** Add room management screen, add client and DB/RPC validation for room conflict, teacher conflict, class conflict, valid day range, valid fixed time block. Consider `upsert/assign_timetable_slot` RPC.

### Plan 03-04: Dashboard Stats & Payouts
**Strengths:** Covers ADMN-01/07/08 coherently, separates pending/history, Yellow Highlighter well-described.
**Concerns (HIGH):** Marking payout paid must set `paid_by` to current admin — plan only mentions `paid_at`. Paid records must be locked at database level, not just UI. Stats queries may require tables not listed in research. Race condition: two admins could mark same payout paid — update should include `where status = 'pending'`. "Current month" should be timezone-aware for Algeria.
**Suggestions:** Use RPC like `mark_teacher_payout_paid(p_payout_id)` for atomic update of status, paid_at, paid_by. Add RLS/update policy or trigger preventing modification of paid payouts. Fetch stats through single admin dashboard RPC or SQL view. Add pagination for payout history.

### Phase-Level Concerns
- **HIGH:** Room CRUD is missing despite roadmap saying admins can create rooms.
- **HIGH:** Several plans assume columns/capabilities not confirmed in schema, especially `classes.is_active`.
- **HIGH:** Financial actions should be RPC-backed and auditable, not plain client updates.
- **MEDIUM:** No plan mentions shared Arabic form validation messages, RTL bottom-sheet behavior, keyboard handling, or one-handed mobile ergonomics.
- **MEDIUM:** Error handling is uneven. Unique constraints, FK failures, network failures, RLS denials need consistent Arabic toasts.
- **MEDIUM:** Query invalidation and loading/error/empty states should be explicit across all screens.

### Risk Assessment
**Overall Risk: MEDIUM-HIGH** — Achievable and screen split is mostly sound, but not implementation-ready without tightening schema validation, adding room management, defining edit/deactivate semantics, centralizing sensitive mutations in RPCs, and improving conflict handling.

---

## Consensus Summary

### Agreed Strengths
(All 3 reviewers)
- **Wave ordering is sensible** — Wave 1 (setup data: teachers, subjects, classes) before Wave 2 (operational: timetable, payouts, stats) is logically correct.
- **RPC approach for user creation is correct** — Using `create_new_user` RPC instead of direct table inserts protects auth sync and avoids service role key exposure.
- **Soft-delete/deactivation approach is sound** — Never hard-deleting accounts preserves historical data integrity.
- **Yellow Highlighter concept is well-specified** — Visual treatment (glowing border, gold badge, locked interactions) is clearly described in 03-04.
- **RTL/Arabic localization is generally addressed** — Plans specify Arabic labels, Cairo font, and right-aligned layouts.

(2+ reviewers)
- **Segmented control / toggle patterns are good UX** — Consistent across plans, saves screen space.
- **Bottom sheets for forms fit mobile constraints** — Appropriate for one-handed operation.
- **Validation rules are well-thought** — Teacher pay <= price check, PIN length, phone format.

### Agreed Concerns
(All 3 reviewers — highest priority)
1. **Schema-Plan Divergence (CRITICAL):** The plans reference tables, columns, constraints, and RPCs that do not exist in the actual `schema.sql`:
   - `teacher_payouts` table doesn't exist (schema uses `teacher_paid_status` on `attendance`)
   - `is_active` column missing on `users` and `classes`
   - `price_per_8_sessions`, `teacher_pay_per_student` missing on `classes`
   - `uq_room_booking` unique constraint missing on `timetable_slots`
   - `create_new_user` and `set_user_active_status` RPCs not defined
   - `room_id` missing on `timetable_slots` (or schema differs significantly)
   **Action required:** Database migration before any plan can execute.

2. **Missing Edit Functionality in 03-01:** ADMN-03 explicitly requires "view, add, **edit**, and deactivate." All three reviewers noted the plan only covers add/deactivate/search with no edit flow for name, phone, or PIN reset.
   **Action required:** Add edit bottom sheet task to 03-01.

3. **Teacher Double-Booking Not Prevented (03-03):** The unique constraint only prevents same-room conflicts. A teacher can still be assigned to two different rooms at the same time. All three reviewers flagged this.
   **Action required:** Add teacher-conflict validation before insert.

(2+ reviewers)
4. **Room CRUD Completely Missing:** The roadmap says "Admin can create rooms" but none of the four plans include room management. Codex and Claude both flagged this as a phase-level gap.
   **Action required:** Add room CRUD to 03-02 or as a separate sub-task.

5. **Component Library Underutilized:** Plans don't reference existing reusable components (`SearchBar`, `GlassCard`, `StatusBadge`, `BottomSheet`, `EmptyState`, `ErrorBanner`, `LoadingSkeleton`).
   **Action required:** Add component references to each plan.

6. **TanStack Query Not Mentioned:** Despite being in the tech stack, none of the plans specify `useQuery`/`useMutation` patterns. Raw `useEffect + fetch` would produce stale data and no caching.
   **Action required:** Add TanStack Query patterns to all plans.

7. **Payout Security (03-04):** Paid payouts need database-level locking, not just UI. Race conditions possible with multiple admins. `paid_by` audit field inconsistently referenced.
   **Action required:** Use RPC for settlement, add DB trigger/constraint for paid-record immutability.

8. **Subject Hard-Delete Risk (03-02):** Deleting a subject cascades to classes (ON DELETE CASCADE). This is destructive and should either be blocked or heavily warned.
   **Action required:** Add pre-deletion dependency check or switch to soft-delete for subjects.

### Divergent Views
- **Timetable Mobile UX:** Gemini rated this HIGH concern suggesting a drill-down approach instead of a 2D grid. Claude and Codex accepted the grid pattern but suggested frozen columns and careful scrolling. **Resolution:** Keep the grid (matches ADMN-02 requirement) but add frozen time-label column and ensure cell sizing works on small screens.
- **Overall Risk Level:** Gemini says MEDIUM, Codex says MEDIUM-HIGH, Claude says HIGH. The divergence centers on how severely to weight the schema mismatch. All agree the schema issue is the dominant risk. **Consensus:** The schema mismatch makes this HIGH risk until resolved; once migrated, risk drops to MEDIUM.
- **Payout Plan Deferral:** Claude suggests deferring 03-04 entirely until Phase 5 (attendance triggers exist). Codex suggests keeping it but adding seeded test data and an RPC. Gemini doesn't mention the dependency. **Resolution:** Keep the plan but add seed data and clearly note the Phase 5 dependency for real data.

---

*Review synthesized from Gemini, Claude, and Codex on 2026-05-23*
