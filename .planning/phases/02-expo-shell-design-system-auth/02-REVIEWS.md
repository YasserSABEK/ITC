---
phase: 02
reviewers: [gemini, codex]
reviewed_at: 2026-05-23T21:45:00Z
plans_reviewed: [02-01-PLAN.md, 02-02-PLAN.md, 02-03-PLAN.md]
---

# Cross-AI Plan Review — Phase 2

## Gemini Review

The implementation strategy for Phase 2 is technically sound and aligns well with the "premium" and "mobile-first" objectives of the ITC project. The modular separation between scaffolding (02-01), UI components (02-02), and Auth logic (02-03) provides a clean development parallel. The use of Expo Router for role-based portal separation is an architectural highlight that ensures long-term maintainability. However, the plan lacks detail on the "RTL reload" lifecycle and empirical UI validation beyond TypeScript checks.

### Strengths
- **Role-Based Routing Architecture**: Utilizing Expo Router groups (`(admin)`, `(teacher)`, etc.) with a root dispatcher is the "gold standard" for multi-portal applications, ensuring users never see navigation for roles they don't possess.
- **Performance-First Auth**: Mapping phone numbers to a internal `.local` domain for Supabase Auth allows for a seamless PIN-only UX while leveraging standard, secure OIDC/JWT flows.
- **Design System Rigor**: Explicitly listing complex components like `ProgressRing` and `GlassCard` early ensures the "premium" aesthetic is baked into the foundation rather than applied as a "skin" later.
- **Secure Persistence**: The choice of `expo-secure-store` for the Supabase session is appropriate for handling sensitive JWTs on mobile.

### Concerns
- **RTL Initialization Loop (HIGH)**: `I18nManager.forceRTL(true)` does not take effect until the app is fully restarted. If a user opens the app for the first time, it may render LTR initially. The plan does not account for a programmatic "Force Reload" or the flash of LTR content on first boot.
- **Verification Gap (MEDIUM)**: "Verification" for all three plans is currently limited to `npx tsc --noEmit`. This confirms type safety but provides zero validation for layout correctness (RTL), font loading, or successful Supabase handshakes.
- **NativeWind v4 Peer Dependencies (LOW)**: NativeWind v4 is a significant shift (Tailwind v4 engine). The plan uses `create-expo-app --no-install` then adds deps; missing peer dependencies for `react-native-reanimated` or `react-native-safe-area-context` could break the build early in 02-01.
- **Auth Loading State (MEDIUM)**: The "Root Dispatcher" strategy in `index.tsx` often causes a "flicker" where the login screen appears for a few milliseconds before the session is resolved from SecureStore. The plan lacks a dedicated "Auth Loading/Splash" transition state.

### Suggestions
- **RTL Fix**: In `_layout.tsx`, add a check: `if (Platform.OS === 'android' && !I18nManager.isRTL) { I18nManager.forceRTL(true); Updates.reloadAsync(); }`. This ensures the first-launch experience is correctly oriented.
- **Enhanced Verification**: Add a "Visual Smoke Test" step to each plan. For 02-02, create a `styleguide.tsx` screen that renders all components in a single scroll view to verify colors, RTL padding, and Cairo font rendering.
- **Haptic Feedback**: For the custom PIN keypad (AUTH-01), include `expo-haptics`. In a low-literacy context, tactile feedback on keypress significantly improves the "premium" feel and reduces input errors.
- **Gesture Handler**: Plan 02-02 mentions `BottomSheet`. Ensure `react-native-gesture-handler` is initialized at the root in 02-01, as it is a common point of failure for bottom-sheet libraries.
- **Auth Hook Guard**: Ensure the `useAuthSession` hook uses `expo-router`'s `useRootNavigationState` to ensure the router is ready before attempting to `router.replace()`, preventing "Navigator not found" errors during boot.

### Risk Assessment: LOW
The overall risk is low because the tech stack is cohesive and the requirements are well-defined. The primary risks are UI-related (RTL glitches and layout shifts) rather than logic-related.

---

## Codex Review

The phase is directionally solid: the three plans cover the right infrastructure, UI foundation, and auth/session flow. The main weakness is that the plans are too high-level for a production mobile shell. Several success criteria are only partially addressed, especially branded splash, exact role tab routes, SecureStore session behavior, logout from any screen, error states, and the stated Phase 1 dependency on `login_user_with_pin` versus the later decision to call `signInWithPassword()` directly.

### PLAN 02-01

**Strengths**
- Correctly starts with Expo, NativeWind, font loading, RTL, and Expo Router before feature work.
- Establishes role route groups early, which supports later role-based routing.
- Includes TypeScript verification.
- Uses splash-screen blocking for async font loading.

**Concerns**
- **HIGH:** Auth strategy inconsistency: roadmap says Phase 2 depends on `login_user_with_pin` RPC, but later plans use `signInWithPassword()`. This must be resolved before implementation.
- **HIGH:** `blank-typescript` does not automatically configure Expo Router entry points. The plan should explicitly update `package.json`, root `app/_layout.tsx`, and any required Expo Router config.
- **MEDIUM:** RTL forcing via `I18nManager.forceRTL(true)` may require app reload and can behave awkwardly if done after first render.
- **MEDIUM:** Role tab layouts are only stubbed. Success criteria require configured tab layouts for each role.
- **MEDIUM:** AUTH-05 requires a branded splash screen, not only waiting for Cairo fonts.
- **LOW:** NativeWind v4 setup is underspecified: `tailwind.config`, `global.css` import location, `nativewind-env.d.ts`, Metro config, and Babel/Reanimated ordering should be explicit.

**Risk Assessment: MEDIUM**

### PLAN 02-02

**Strengths**
- Covers every component required by COMP-01, including `BottomNav`.
- Keeps components shared and typed from the start.
- Calls out RTL support and consistent styling.
- Reasonable scope for a standalone UI phase.

**Concerns**
- **HIGH:** The component plan is too vague to guarantee production-ready behavior. It does not define props, variants, accessibility labels, disabled/loading states, or error states.
- **HIGH:** COMP-02 requires 48x48px minimum touch targets, but there is no verification strategy for this.
- **MEDIUM:** `BottomSheet` in React Native usually needs careful handling of gesture-handler, Reanimated, keyboard avoidance, safe areas, backdrop behavior, and Android performance.
- **MEDIUM:** Glassmorphism can be expensive or inconsistent on Android. The plan should define whether it uses `expo-blur`, semi-transparent views, or a fallback.
- **MEDIUM:** `BottomNav` may duplicate Expo Router tabs unless its relationship to route tab bars is clarified.
- **LOW:** `ProgressRing` may require `react-native-svg`; this dependency is not mentioned.

**Risk Assessment: MEDIUM**

### PLAN 02-03

**Strengths**
- Covers the core auth path: Supabase client, SecureStore persistence, session listener, JWT role extraction, login UI, and dispatcher route.
- Matches the phone-to-local-email mapping decision.
- Uses role-based routing as a first-class concern.
- Keeps auth state in a hook, which is a reasonable boundary.

**Concerns**
- **HIGH:** Major inconsistency: success criteria say login authenticates against `login_user_with_pin` RPC, while user decisions and plan use `supabase.auth.signInWithPassword()`. Pick one.
- **HIGH:** Supabase JS already manages sessions if configured with custom storage. The plan should avoid double-storing tokens manually.
- **HIGH:** Logout from "any screen" is not actually planned. There needs to be a shared logout action exposed in role layouts/profile/settings.
- **HIGH:** JWT decoding for role must be robust. It should validate allowed roles, handle missing `app_metadata.role`, expired sessions, malformed tokens, and refresh events.
- **MEDIUM:** `onAuthStateChange` plus router redirects can create race conditions or redirect loops if root layout, index dispatcher, and login all route independently.
- **MEDIUM:** PIN keypad lacks important states: invalid phone, incomplete PIN, loading, disabled submit, wrong PIN, network failure, Supabase unavailable, account disabled, rate limiting.
- **MEDIUM:** Session persistence verification is underspecified. Relaunch behavior should be tested explicitly.
- **LOW:** Phone normalization for Algerian numbers needs exact rules: spaces, `+213`, leading zero, Arabic numerals if relevant.

**Risk Assessment: HIGH**

### Overall Risk Assessment: MEDIUM-HIGH

---

## Consensus Summary

Both independent reviewers identified the same critical issues, which increases confidence that these are real blockers.

### Agreed Strengths
- Role-based Expo Router groups with root dispatcher is the right architecture.
- Phone-to-email mapping for Supabase Auth is a clean approach.
- Modular plan separation (scaffold → components → auth) is logical.
- `expo-secure-store` is the correct choice for JWT persistence.

### Agreed Concerns (Highest Priority)
1. **Auth Contract Mismatch (HIGH)** — ROADMAP success criteria says `login_user_with_pin` RPC, but CONTEXT and plans use `signInWithPassword()`. These are fundamentally different approaches. Must pick one and align all documents.
2. **RTL First-Launch Behavior (HIGH)** — `I18nManager.forceRTL(true)` requires an app reload to take effect. The app may flash LTR on first boot. Neither plan defines the reload strategy.
3. **Logout Not Planned (HIGH)** — Requirement AUTH-04 says "logout from any screen." No plan actually implements a logout button or action in any role layout.
4. **Insufficient Verification (MEDIUM)** — All three plans verify with only `npx tsc --noEmit`. Zero runtime validation: no component rendering tests, no auth flow tests, no session persistence tests.
5. **Auth Loading Flicker (MEDIUM)** — Root dispatcher checking SecureStore will show login screen briefly before redirecting. No loading/splash guard is planned.
6. **Component APIs Undefined (MEDIUM)** — Components are listed by name but props, variants, error states, and touch target verification are not specified.

### Divergent Views
- **Risk Level**: Gemini rated LOW overall; Codex rated MEDIUM-HIGH. The difference is likely that Gemini focused on tech stack cohesion (which is good) while Codex focused on implementation detail gaps (which are significant). Codex's assessment is more appropriate for a production build.
- **BottomNav**: Gemini did not flag this; Codex noted it may duplicate Expo Router's built-in tab bar. Needs clarification.
- **Branded Splash**: Gemini did not mention AUTH-05 (branded splash); Codex flagged it as missing.

---

## Action Items Before Execution

1. **Resolve auth contract** — Update ROADMAP.md success criteria to match the Option A approach (`signInWithPassword`), or revert plans to use the RPC. Do not leave both in the documents.
2. **Add RTL reload logic** — In 02-01 plan, add explicit task for `Updates.reloadAsync()` after `forceRTL(true)` on first launch.
3. **Add logout to all role shells** — In 02-03 or a new task, add a shared logout button/component wired into every role layout.
4. **Add auth loading state** — In 02-03, add a loading/splash screen that blocks rendering until session is resolved.
5. **Expand verification** — Add runtime verification steps: component styleguide screen, auth flow test (login → persist → relaunch → logout), and Android emulator visual check.
6. **Define component APIs** — In 02-02, add a props/interface definition task before building each component.
7. **Add branded splash config** — In 02-01, add `app.json` splash screen configuration for AUTH-05.
