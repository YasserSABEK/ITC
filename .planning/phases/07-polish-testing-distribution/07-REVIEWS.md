---
phase: 07
reviewers: [gemini, codex]
reviewed_at: 2026-05-24T16:15:00Z
plans_reviewed: ["07-01-PLAN.md", "07-02-PLAN.md"]
---

# Cross-AI Plan Review — Phase 07

## Gemini Review

### Summary
The plans for Phase 7 provide a solid foundation for transitioning from a "functional" app to a "production-ready" product. Plan 07-01 addresses the visual and resilient aspects of the UI, while Plan 07-02 focuses on the technical delivery via EAS. However, there is a **significant gap** between the Roadmap/Context requirements and the actual tasks listed: the **End-to-End Business Integration Tests** (the attendance-decrement-payout chain) are explicitly required in the roadmap but are missing from the task lists. Additionally, technical nuances regarding EAS environment variables and specific UI edge cases in RTL need more explicit handling.

### Strengths
- **User-Centric Resilience**: The inclusion of a global Error Boundary and a real-time Network Status Banner is excellent for the target demographic (low-literacy, mobile-first users) who may encounter flaky connectivity.
- **Visual Consistency**: Utilizing shimmer skeletons instead of generic spinners aligns with the "premium" goal and improves perceived performance.
- **Arabic-First Approach**: Explicitly planning for Arabic localized strings in error boundaries and empty states ensures the RTL requirement isn't an afterthought.
- **Correct EAS Targeting**: Identifying `buildType: "apk"` in the preview profile is the correct approach for internal distribution in an environment where Play Store access might not be the primary delivery method.

### Concerns
- **HIGH: Missing Integration/E2E Testing Task** — Both the `ROADMAP.md` and `CONTEXT.md` emphasize "End-to-End Business Integration Tests" to verify the core business logic (attendance → subscription decrement → payout creation). Without a dedicated task to write and run these tests, the "Success Criteria #2" of the roadmap cannot be met.
- **MEDIUM: EAS Environment Variable Management** — Standalone APKs built via EAS require `EXPO_PUBLIC_` variables to be explicitly configured in the EAS dashboard or via `eas secret:create`. The plan mentions configuring `eas.json` but doesn't mention secrets.
- **MEDIUM: Optimistic Update Fallbacks** — `CONTEXT.md` mentions "robust fallback handlers" for attendance and payouts. Plan 07-01 lists "Polish Loading Skeletons" but doesn't explicitly task the implementation of these `onError` rollbacks.
- **LOW: RTL Header/Banner Collision** — Top-floating banners can overlap with Expo Router's header titles or back buttons, especially in RTL layouts where the "back" icon is on the right.

### Suggestions
1. Add a "Business Logic Validation" Task — Create a new sub-plan (07-03) or add tasks to 07-02 to implement the integration tests. These should specifically mock the Supabase client to verify the chain of triggers and RPCs.
2. Explicit EAS Secret Setup — Add a step in 07-02 to sync `.env` variables to EAS: `eas secret:push`.
3. Local vs. Cloud Build Clarification — Ensure the build environment has the necessary Android SDK/JDK dependencies, or pivot to cloud builds if local resources are limited.
4. Skeleton Audit List — Instead of a generic "audit," define the critical screens requiring skeletons: `(student)/timetable`, `(teacher)/myclasses`, and `(superadmin)/payments`.
5. Refine Error Boundary — Ensure the Error Boundary doesn't just show a "Try Again" button but also attempts to clear the TanStack Query cache (`queryClient.clear()`) to prevent the app from immediately re-crashing on the same stale data.

### Risk Assessment: **MEDIUM**
The risk is MEDIUM primarily because the technical tasks for "Polish" and "Build" are well-understood and straightforward. However, the omission of the integration testing suite—which is a core success criterion—means the phase could be "finished" without actually proving the app works correctly. If the testing tasks are added and EAS secrets are addressed, the risk drops to LOW.

---

## Codex Review

### Plan 07-01: Global Resiliency & Visual Polish

#### Summary
The plan covers important polish work, but it is too broad and under-specified for a production hardening phase. It addresses global error UI, offline awareness, skeletons, and empty states, but it does not define the exact screens, files, state contracts, or regression tests needed to prove "every screen" is handled. The largest gap is that Phase 7's required business-rule integration tests are not actually included here or in 07-02.

#### Strengths
- Targets the right user-facing quality areas: loading, empty, error, and offline states.
- Uses appropriate Expo/React Native primitives: Expo Router error boundary and NetInfo.
- Keeps localization in mind with Arabic fallback text.
- Introduces reusable UI primitives instead of one-off loading and empty states.
- Includes basic verification through TypeScript and manual offline/error checks.

#### Concerns
- **HIGH:** Missing the phase's core business integration tests: attendance → decrement → completion → payout, undo → rollback, and session completion.
- **HIGH:** "All main lists" is not actionable. The plan needs an explicit screen/file audit, otherwise success criteria are subjective.
- **HIGH:** Mocking Supabase alone would not prove database-level business rules, triggers, RPCs, RLS, or transactional behavior.
- **MEDIUM:** Error boundary retry behavior is vague. Expo Router's `ErrorBoundary` gives a retry/reset path, but TanStack Query errors require `QueryErrorResetBoundary` or deliberate query reset logic.
- **MEDIUM:** Runtime exceptions and async/query errors are different failure classes. The plan may catch render errors but miss failed network requests unless screens wire error states consistently.
- **MEDIUM:** Offline banner needs safe-area/header positioning, RTL layout, initial unknown network state handling, and `isInternetReachable === null` handling to avoid false offline flashes.
- **MEDIUM:** Skeleton shimmer animations across many lists can create performance issues on low-end Android devices if overused or rendered per-row without limits.
- **LOW:** Theme colors are specified, but there is no mention of Cairo font, 48px touch targets, accessibility labels, or Arabic copy consistency.
- **LOW:** "Install/reference NetInfo" is ambiguous. If the dependency is missing, the plan should include exact package installation and Expo compatibility check.

#### Suggestions
- Add an explicit screen audit table with columns: route, loading state, empty state, error state, retry behavior, owner component.
- Add a dedicated integration-test task to this phase, or create a missing `07-03` plan.
- Test real business behavior against Supabase local or a disposable test database, not only mocked `supabase-js`.
- Define exact commands for tests, for example `npx jest ...`, Supabase local setup, seed/reset commands, and expected assertions.
- Wrap TanStack Query error boundary flows with `QueryErrorResetBoundary` if query errors are intended to reach the global fallback.
- Treat global error boundary as last-resort crash UI; normal API failures should remain screen-level toast + retry states.
- Add NetInfo edge cases: initial unknown state, captive portal/no internet, regained connection, rapid toggling.
- Limit skeleton count per list and verify on Android API 26 or a low-end emulator.
- Define shared Arabic empty-state copy patterns so empty states are instructional, not decorative.

#### Risk Assessment: **MEDIUM-HIGH**
The direction is sound, but the current plan is not verifiable enough. The major risk is false confidence: the app may look polished in common paths while critical business-rule failures, query errors, and database rollback cases remain untested.

### Plan 07-02: EAS Build & Distribution Setup

#### Summary
This plan correctly identifies the minimum EAS configuration needed for an APK preview build, but it stops short of a full distribution-ready setup. It covers `eas.json` and app metadata, but does not handle credentials, environment variables, build reproducibility, native permissions validation, artifact testing, or actual distribution to 3+ UAT users.

#### Strengths
- Uses the correct EAS preview APK direction with `android.buildType: "apk"`.
- Separates development, preview, and production profiles.
- Includes package naming and versioning.
- Recognizes manifest metadata, icons, splash, and permissions as release blockers.
- Keeps preview builds independent from store distribution.

#### Concerns
- **HIGH:** Does not address EAS credentials despite the roadmap decision requiring secure keystore and developer configuration inside EAS project credentials.
- **HIGH:** Does not include actual APK generation or installation validation on Android devices.
- **HIGH:** Does not cover UAT distribution to 3+ users, which is one of the phase success criteria.
- **HIGH:** Missing environment variable handling for Supabase URL/anon key and any runtime config used by the app.
- **MEDIUM:** `app.json` may not be the actual source of truth if the project uses `app.config.ts/js`.
- **MEDIUM:** Local EAS builds require platform tooling, Java/Android SDK setup, and Expo/EAS CLI versions. The plan does not list prerequisites.
- **MEDIUM:** Permissions are underspecified. Camera permission should only be added if QR scanning exists; unnecessary permissions can reduce user trust.
- **MEDIUM:** No build artifact naming, storage, checksum, or release notes process.
- **MEDIUM:** No install smoke test: login, role routing, attendance flow, teacher/student portal checks.
- **LOW:** Android package `com.itc.mobile` may be acceptable, but should be confirmed as unique and final before signing.
- **LOW:** No versionCode bump policy beyond initial `1`.

#### Suggestions
- Add credentials setup explicitly: EAS project link, Android keystore ownership, credential storage policy, and who has access.
- Add build commands: `eas build --platform android --profile preview` and, if local is required, `--local` with prerequisites.
- Add a release checklist: install APK, launch app, authenticate with test users, verify each role's first screen, run one critical business workflow.
- Add environment config validation for preview builds, including Supabase project target and non-production safety if applicable.
- Confirm whether config lives in `app.json` or `app.config.*` before editing.
- Add distribution task: upload APK location, share instructions, collect feedback from admin/teacher/student users.
- Add rollback/rebuild guidance: how to invalidate a bad APK and issue versionCode `2`.
- Avoid adding Android permissions unless the corresponding feature is present and tested.

#### Risk Assessment: **MEDIUM**
The EAS configuration itself is straightforward, but the plan underestimates release operational risk. Credentials, env config, and real-device validation are the parts most likely to block or produce an unusable APK.

### Overall Phase Review

#### Summary
The two plans cover visual polish and build configuration, but they do not fully achieve Phase 7. The biggest missing piece is business-rule integration testing, which is explicitly listed as a success criterion. The second major gap is distribution follow-through: producing an installable APK is not the same as distributing it to test users and validating it on real devices.

#### Cross-Plan Concerns
- **HIGH:** No complete test plan for the core attendance/subscription/payout chain.
- **HIGH:** No RLS/security validation for role-based behavior before APK distribution.
- **HIGH:** No UAT execution plan for admin, teacher, and student users.
- **MEDIUM:** Too much relies on manual verification without command-verifiable acceptance criteria.
- **MEDIUM:** Plans do not define exact files/routes affected, making scope and completion hard to review.
- **MEDIUM:** Error handling, offline warning, and build setup are independent workstreams but have no sequencing or ownership boundaries.
- **LOW:** Arabic localization is mentioned, but not treated as a verification item across all new UI states.

#### Recommended Changes Before Execution
- Add a third plan: `07-03 Business Integration Tests & UAT Validation`.
- Make `07-01` include a route-by-route polish checklist.
- Make `07-02` include credentials, env config, APK build, APK install, and UAT distribution.
- Add acceptance commands for TypeScript, unit/integration tests, build validation, and APK smoke testing.
- Define "done" with evidence: test output, build artifact, installed device screenshots/logs, and UAT feedback records.

#### Overall Risk Assessment: **HIGH until revised.**
The plans are directionally correct but incomplete against the stated Phase 7 success criteria. They can produce visible polish and an EAS config, but they do not yet prove the business rules, signing setup, APK installability, or real-user distribution required for this phase to be considered complete.

---

## Consensus Summary

### Agreed Strengths
1. **Right primitives chosen** — Both reviewers praise the use of Expo Router ErrorBoundary, NetInfo, shimmer skeletons, and EAS APK builds. The technical direction is sound.
2. **Arabic-first approach** — Both agree that localized Arabic strings in error/empty states are well-considered for the target demographic.
3. **Correct EAS APK targeting** — Both confirm `buildType: "apk"` with `distribution: "internal"` is the right call for the Algerian school context.

### Agreed Concerns
1. **HIGH: Missing integration tests** — Both reviewers flag this as the #1 gap. The roadmap explicitly requires business-rule integration tests (attendance → decrement → payout chain, undo rollback), but neither plan addresses them. *Action: Add a 07-03 plan or extend existing plans.*
2. **HIGH: EAS credentials and env vars** — Neither plan mentions EAS secret management (`eas secret:create`/`eas secret:push`), keystore setup, or `EXPO_PUBLIC_*` variables. An APK built without these will fail at runtime.
3. **HIGH: UAT distribution** — Success criterion #4 requires APK distribution to 3+ test users. No plan covers this.
4. **MEDIUM: Under-specified 07-01** — "All main lists" and "every screen" are vague. Both reviewers call for a route-by-route audit table.
5. **MEDIUM: Error boundary specifics** — Needs `QueryErrorResetBoundary`, cache clearing (`queryClient.clear()`), and distinction between render errors vs async errors.
6. **MEDIUM: NetInfo edge cases** — Initial unknown state, `isInternetReachable === null`, rapid toggling, and safe-area positioning in RTL need handling.

### Divergent Views
- **Gemini sees MEDIUM risk** if integration tests are added. **Codex sees HIGH risk** until revised, citing also RLS validation and verifiable acceptance criteria. Codex is more pessimistic about the gap between "looks polished" and "is production-ready."
- **Codex suggests testing against a real Supabase local instance** (not just mocks). Gemini suggests mocking the Supabase client. The middle ground: mock for frontend unit tests, use Supabase local or a disposable test project for trigger/RPC integration tests.

### Action Items Before Execution
| Priority | Action | Owner |
|----------|--------|-------|
| P0 | Add `07-03` plan: Business Integration Tests — test triggers, RPCs, attendance→payout chain, undo rollback, RLS policies | Planner |
| P0 | Add EAS credentials + env secrets (`eas secret:push`) to 07-02 | Planner |
| P0 | Add UAT distribution task to 07-02 — share APK with 3+ role-based test users | Planner |
| P1 | Add route-by-route screen audit table to 07-01 (loading/empty/error per screen) | Planner |
| P1 | Clarify ErrorBoundary retry behavior with `queryClient.clear()` and `QueryErrorResetBoundary` | Planner |
| P1 | Add NetInfo edge cases: unknown initial state, rapid toggling, safe-area positioning | Planner |
| P2 | Confirm app config source of truth (`app.json` vs `app.config.ts`) before editing | Executor |
| P2 | Add install smoke test checklist to 07-02 (login, role routing, one attendance flow) | Planner |
