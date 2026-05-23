---
phase: 6
reviewers: [gemini, codex]
reviewed_at: 2026-05-24T00:30:00+01:00
plans_reviewed: [06-01-PLAN.md]
---

# Cross-AI Plan Review — Phase 6

## Gemini Review

### Summary
The implementation plan for the Student Portal is well-structured and directly addresses the core requirements (STUD-01 through STUD-04). It leverages the existing architectural patterns (GlassCard, ProgressRing, Arabic localization) and correctly identifies the complex data relationships in Supabase (nested joins for timetable slots). The plan is highly focused on the "8-session cycle" logic which is central to the school's operations. The primary complexity lies in the grouping of timetable slots by day in an RTL context and handling potential multiple active subscriptions.

### Strengths
- **Correct Data Mapping:** Appropriately identifies the join path (`student_classes` → `classes` → `timetable_slots`) required to build a personalized student view.
- **Localized UI Focus:** Explicitly mentions Arabic day headers, Arabic locale for dates, and the use of the Cairo font, ensuring consistency with the project's design constraints.
- **UX-Centric Details:** Includes `Pull-to-Refresh`, `LoadingSkeleton`, and `EmptyState`, which are critical for a production-grade mobile experience.
- **Logical Credit Tracking:** The calculation for the `ProgressRing` correctly implements the 8-session logic defined in the project constraints.
- **Security Alignment:** Acknowledges that RLS policies are the primary defense for student data privacy.

### Concerns
- **Multiple Active Subscriptions (MEDIUM):** The plan describes the subscription section but is slightly ambiguous on whether it handles multiple active classes (e.g., a student enrolled in both English and French). If a student has two subscriptions, the UI must render a list of cards, each with its own `ProgressRing` and warning banner.
- **Timetable Day Indexing (LOW):** The plan notes "Saturday=0 to Thursday=5". While standard in some systems, JS `Date.getDay()` usually maps Sunday to 0. Since the school operates Saturday–Thursday, custom mapping logic is needed to ensure the sort order in the UI matches the local week (starting Saturday).
- **Payment List Growth (LOW):** While students typically have few payments, fetching the entire history without basic pagination or a limit could eventually impact performance, though likely not an issue for the initial launch.
- **Missing Teacher Photos (LOW):** The UI spec mentions "Teacher Name" in the `GlassCard`. If the design system allows, adding teacher avatars/photos (if available in the schema) would improve the "premium" feel mentioned in the project context.

### Suggestions
- **Componentize the Subscription Card:** Instead of building the subscription logic directly into `subscriptions.tsx`, create a `SubscriptionCard` component that takes a subscription object. This cleanly handles the "multiple classes" scenario and encapsulates the `ProgressRing` and warning logic.
- **Refine Warning Banner Logic:** Ensure the warning banner specifies *which* class is low on credits (e.g., "Subscription for English is ending") if multiple subscriptions exist.
- **Day Header Localization:** Use a utility function to map the day index to the Arabic string (`السبت`, `الأحد`, etc.) to keep the TSX clean.
- **Empty State Diversity:** Use different `EmptyState` illustrations or text for "No classes today" vs. "No payments yet" to provide better context to the user.
- **Explicit TanStack Query usage:** Ensure the "Tasks" explicitly mention using `useQuery` hooks for the fetching logic to maintain consistency with the project's state management strategy.

### Risk Assessment
**Overall risk: LOW.** The scope is well-contained, leverages existing components, and directly maps to requirements. The primary concerns are UI-level (multiple subscriptions, day indexing) rather than architectural.

---

## Codex Review

### Summary

The plan is directionally solid and covers the core Phase 6 surface: timetable, active subscription progress, warning state, and payment history. It is appropriately scoped to two student screens and matches the launch requirements. The main weakness is that the data-access details are still too vague for a production implementation: student identity mapping, enrollment status filters, Supabase relationship shape, error states, and edge cases around multiple subscriptions/payments need to be locked down before implementation.

### Strengths

- Covers all four stated requirements: STUD-01 through STUD-04.
- Scope is focused: only `timetable.tsx` and `subscriptions.tsx`.
- Good alignment with user decisions: Arabic UI, RTL, day grouping, ProgressRing, warning banner, payment history.
- Includes mobile-appropriate behavior with loading, empty states, and pull-to-refresh.
- Avoids over-engineering: no new backend/API layer proposed if Supabase RLS already supports the queries.
- Verification includes TypeScript compilation, which is a necessary baseline.

### Concerns

- **HIGH:** Student identity mapping is underspecified. The plan says use `useAuthSession` and `user.id`, but it must confirm whether `student_classes`, `student_subscriptions`, and `payments` filter by `auth.uid()`, `students.user_id`, or `students.id`. Mixing auth user IDs and student profile IDs is a common source of empty dashboards or data leaks.
- **HIGH:** Query filters are incomplete. Timetable should likely include only active/current enrollments, active classes, and non-archived timetable slots. Payments may need to exclude voided/refunded/draft rows if those states exist.
- **MEDIUM:** Error handling is not described. The plan mentions loading and empty states, but not failed Supabase queries, partial failures where subscriptions load but payments fail, or offline/slow-network behavior.
- **MEDIUM:** Supabase nested select shape is risky without exact relationship names. `student_classes → classes → timetable_slots` may not directly expose subject, teacher, and room depending on schema. The plan should specify the exact select payload or verify relationships before implementation.
- **MEDIUM:** Multiple active subscriptions are not fully addressed. The UI should define whether each subscription gets its own progress ring and warning banner, and how subscriptions are ordered.
- **MEDIUM:** Progress calculation assumes a fixed total of 8. That matches the business rule, but the implementation should clamp values and preferably use a `sessions_total`/block size field if available. Negative or greater-than-8 `sessions_remaining` values should not break the ring.
- **MEDIUM:** Payment history may become unbounded. For a student this is probably small, but production code should still order by date descending and consider a reasonable limit or pagination if payments can accumulate over years.
- **LOW:** Receipt formatting as `00X` may be wrong if receipt numbers are stored as strings, have prefixes, or are already formatted. The plan should display the canonical receipt number when present.
- **LOW:** Verification is too thin. `tsc --noEmit` catches type errors but does not verify RTL layout, warning thresholds, empty states, or query behavior.

### Suggestions

- Add a data-contract step before implementation:
  - Identify the canonical student identifier.
  - Write exact Supabase selects for timetable, subscriptions, and payments.
  - Confirm relationship aliases for subject, teacher, room, and class.
- Use TanStack Query explicitly:
  - Stable query keys like `['student', user.id, 'timetable']`.
  - `enabled: !!user?.id`.
  - Separate queries for timetable, subscriptions, and payments unless there is a clear benefit to combining them.
- Add robust filtering:
  - Only active student-class enrollments.
  - Only active subscriptions.
  - Only confirmed/paid payments.
  - Sort timetable by `day_of_week`, then `start_time`.
  - Sort payments by payment date descending.
- Define edge behavior:
  - No enrolled classes.
  - No active subscription.
  - Multiple active subscriptions.
  - `sessions_remaining` is `0`, `1`, `null`, negative, or greater than `8`.
  - Missing teacher/room values.
- Add user-visible error states using the existing `ErrorBanner`/`Alert` component.
- Format Arabic and numbers deliberately:
  - Dates with `ar-DZ`.
  - Currency as DZD, ideally via `Intl.NumberFormat`.
  - Times consistently from stored timetable values without accidental UTC conversion.
- Strengthen verification:
  - Run `npx tsc --noEmit`.
  - Add at least one manual or fixture-based check for each state: loaded data, empty state, warning at `1`, warning at `0`, no warning at `2`.
  - Verify both light/dark mode and RTL alignment on a mobile viewport.

### Risk Assessment

**Overall risk: MEDIUM.**

The UI scope is manageable and aligned with the phase goals, but the plan depends heavily on correct Supabase relationship paths and student identity filtering. If those are wrong, the screens may silently show empty data or, worse, the wrong student data. Tightening the data contract, filters, and error states would make this plan ready to implement with low residual risk.

---

## Claude Review

*Claude CLI could not be invoked (session error or CLI unavailable). Skipped for this review cycle.*

---

## Consensus Summary

### Agreed Strengths
- Both reviewers agree the plan is well-scoped, covering all four STUD requirements without scope creep.
- Arabic localization, RTL layout, and shared component reuse (GlassCard, ProgressRing, EmptyState) are correctly identified and praised.
- The 8-session ProgressRing calculation and warning banner logic are sound.
- Pull-to-refresh and loading/empty states show good mobile UX awareness.

### Agreed Concerns (Priority Order)
1. **Data identity mapping is underspecified** (HIGH — Codex flagged, Gemini implicitly assumed correct). The plan says `useAuthSession` → `user.id` but does not confirm whether RLS policies and table columns use `auth.uid()` consistently. This is the #1 risk for empty dashboards or data leaks.
2. **Multiple active subscriptions not fully addressed** (MEDIUM — both reviewers). A student may be enrolled in English + French simultaneously. The UI must show a list of subscription cards, each with its own ProgressRing and class-specific warning banner.
3. **Error handling is missing** (MEDIUM — Codex). The plan covers loading and empty states but not Supabase query failures, partial failures, or retry logic.
4. **Supabase nested select shape is unverified** (MEDIUM — Codex). The `student_classes → classes → timetable_slots` join path with `subject`, `teacher`, `room` aliases must be confirmed against the actual schema before implementation.
5. **Timetable day indexing** (LOW — Gemini). Saturday=0 convention needs explicit mapping logic; JS `Date.getDay()` uses Sunday=0.

### Divergent Views
- **Gemini sees LOW risk; Codex sees MEDIUM risk.** Gemini focused on UI/component-level concerns; Codex identified deeper data-contract risks. The Codex assessment is more accurate — data mapping errors would silently break the feature.
- **Payment pagination:** Gemini flagged it as a minor future concern; Codex called it a MEDIUM concern for production robustness. Given that students may stay enrolled for years, a `.limit(50)` on payments is cheap insurance.
- **Componentization:** Gemini suggested extracting `SubscriptionCard` as a component; Codex focused more on data-contract issues. Both are valid — componentization improves testability and handles the multi-subscription case.

---

## Action Items for Planning

1. **Lock down the student identifier** before coding: confirm whether tables use `auth.uid()` or a separate `student_id` UUID, and document the exact join path.
2. **Add query filters** to the plan: active enrollments only, active subscriptions only, payments ordered by date desc with a limit.
3. **Specify TanStack Query** usage explicitly with query keys and `enabled` guards.
4. **Add error state handling** to the plan: `ErrorBanner` on query failure, retry button.
5. **Handle multiple subscriptions** explicitly: render a `<FlatList>` of subscription cards, each with its own ProgressRing and warning.
6. **Add day-index mapping utility** to avoid Sunday=0 vs Saturday=0 confusion.
7. **Strengthen verification:** add manual checklists for warning states (1 remaining, 0 remaining, 2+ remaining), empty states, and RTL alignment.
