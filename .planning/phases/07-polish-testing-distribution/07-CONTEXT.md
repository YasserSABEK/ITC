# Phase 7: Polish, Testing & Distribution - Context

**Gathered:** 2026-05-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Harden the application with polished error handling, loading states, empty states, comprehensive integration testing of core business flows (attendance-payment-payout), and configure EAS Build for signed Android APK generation and test distribution.

</domain>

<decisions>
## Implementation Decisions

### Visual Polish & States
- **Loading Skeletons:** Ensure every single major screen uses the custom skeleton shimmer loaders during TanStack Query fetching states instead of generic spinner indicators.
- **Empty States:** Ensure all list views (e.g. Secretary student results, Teacher timetable, Student payments ledger) render a localized Arabic empty illustration with clear instructional action texts.
- **Offline Network Warning:** Ensure the offline connection banner is fully hooked up to a native status listener, sliding down from the top header when network connectivity is lost.

### Error Handling & Resilience
- **Global Error Boundary Fallback:** Wrap the main root layout (`app/_layout.tsx`) with a custom error boundary component that catches runtime exceptions, logs them to console, and presents a sleek Arabized crash screen with a "Try Again" reload action.
- **Optimistic Update Safety:** Ensure attendance marking and payout actions have robust fallback handlers in their `onError` TanStack Query callbacks to automatically rollback state if API writes fail.

### End-to-End Business Integration Tests
- **Attendance-Subscription-Payout Flow:** Implement localized database-level integration tests (or Jest-based simulation tests) proving the following unified core chain:
  1. Attendance log insert -> decrements `student_subscriptions.sessions_remaining`.
  2. Remaining sessions drop to 0 -> subscription switches status to 'completed'.
  3. Student registration & payment -> increments `student_subscriptions.sessions_remaining` to 8 and immediately provisions `teacher_payouts` ledger entry.
  4. Attendance delete (Undo) -> rolls back subscription decrement and deletes the associated unpaid teacher payout row.

### EAS Build & Distribution Pipelines
- **EAS Build Configuration (`eas.json`):** Set up a stable `eas.json` configuration profile with `development`, `preview`, and `production` profiles. Target `preview` to compile directly to a standalone signed APK (`"buildType": "apk"`, `"developmentClient": false`).
- **EAS Credentials:** Secure local keystore and Google Play Services developer configurations inside EAS project credentials.

### Claude's Discretion
- Shimmer skeleton animation speeds, colors, and layout densities.
- Toast display timing, style details, and text wording for native error messages.
- Test suite structure (combination of local SQLite/Postgres mocks or script simulations).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Specifications
- `itc-mobile/CLAUDE.md` — Local project command conventions, build guidelines, and imports.
- `.planning/ROADMAP.md` — Project milestones, phases, and success criteria.
- `schema.sql` — Full database schema, columns, and foreign keys.

### Authentication & API Contracts
- `itc-mobile/app/login.tsx` — Custom PIN keypad authentication screen.
- `itc-mobile/src/hooks/useAuthSession.ts` — Authentication state hook.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `<GlassCard>` (`itc-mobile/src/components/GlassCard.tsx`): Shared design component.
- `useLogout` (`itc-mobile/src/hooks/useLogout.ts`): Unified logout hook.
- `queryClient.clear()` integration: Implemented to flush state between role switches.

### Established Patterns
- Cairo/Inter font combination. Cairo handles titles/Arabic texts; Inter handles numbers, time formats, and codes.
- Arabized right-to-left layout constraints using NativeWind CSS classes.

### Integration Points
- `itc-mobile/app/_layout.tsx` — Roots error boundaries, global providers, Cairo font loader, and tab layouts.
- `eas.json` — Root config file for Expo Application Services.

</code_context>

<specifics>
## Specific Ideas

- Empty states should display localized and encouraging copy: "لا يوجد حصص متبقية في اشتراكك. يرجى تجديده من مكتب الاستقبال"
- The Global Error boundary must completely capture the error stack and display a user-friendly Arabized recovery card instead of crashing the Expo runtime.

</specifics>

<deferred>
## Deferred Ideas

- Direct submission to Google Play Store Console (moved to v1.1 scope, current scope is direct APK testing).

</deferred>

---

*Phase: 07-polish-testing-distribution*
*Context gathered: 2026-05-24*
