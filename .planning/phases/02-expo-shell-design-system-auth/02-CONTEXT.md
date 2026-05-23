# Phase 2: Expo Shell, Design System & Auth - Context

**Gathered:** 2026-05-23
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers the mobile frontend application shell using Expo (SDK 52) and Supabase:
1. Bootstrapping the React Native codebase in a new `itc-mobile` folder.
2. Integrating NativeWind v4, Cairo Font, and Native RTL (Right-to-Left) configuration inside `app.json` (no JS reload hack).
3. Structuring role-based route tab screens using Expo Router's native `<Tabs>` component.
4. Implementing the robust, touch-optimized PIN login screen with Algerian phone normalization, visual scale-down touch states, Arabic error handling, and a forgot-PIN WhatsApp helper.
5. Implementing a global Error Boundary, an Offline Status Banner, and a centralized `useLogout()` hook.

</domain>

<decisions>
## Implementation Decisions

### 1. Project Scaffolding & Setup
- **Directory**: The mobile app will be initialized in `itc-mobile/` in the workspace root.
- **Expo SDK Version**: SDK 52.
- **Styling**: NativeWind v4 (Tailwind CSS v4 for React Native).
- **Navigation**: Expo Router (file-based navigation).
- **Native RTL**: Configured at compile-time in `app.json` via `expo-build-properties` to force RTL layout at OS-level before Javascript runs, eliminating first-boot LTR layout flashes.
- **Font**: Cairo (Regular, Medium, Bold) loaded on splash screen launch via `expo-font` and `expo-splash-screen`.

### 2. Global Shell Components & Cut Specs
To avoid the "design system trap", we defer visual-only components (GlassCard, StatusBadge, ProgressRing, SearchBar, LoadingSkeleton) to their respective portal screen phases (Phases 3 to 6).
We will implement ONLY the shell-level components:
- **Global Error Boundary**: Catches unhandled JS exceptions and displays a user-friendly, localized Arabic screen: "لقد حدث خطأ غير متوقع. يرجى إعادة محاولة تشغيل التطبيق."
- **Offline Network Banner**: Uses `@react-native-community/netinfo` to show a non-intrusive banner when offline: "لا يوجد اتصال بالإنترنت. يعمل التطبيق في وضع القراءة فقط."
- **Custom BottomSheet**: Sliding modal sheet using `react-native-gesture-handler` and `react-native-reanimated` for layouts.

### 3. Navigation Tab layouts
Instead of a custom BottomNav, we styling and reuse Expo Router's built-in `<Tabs>` component (handling caching, native transitions, and deep linking automatically).
- `/app/login.tsx` - PIN keyboard.
- `/app/(admin)` - Tab navigation using `<Tabs>`: Classes, Timetable, Teachers, Payouts.
- `/app/(secretary)` - Tab navigation using `<Tabs>`: Students, Subscriptions, Payments.
- `/app/(teacher)` - Tab navigation using `<Tabs>`: My Classes, Attendance, Profile.
- `/app/(student)` - Tab navigation using `<Tabs>`: Timetable, Subscriptions.
- `/app/index.tsx` - Root dispatcher checking session status and routing to correct folder.

### 4. PIN Keypad & Login Screen Specification
- **Keypad Design**: Grid layout of buttons (1-9, Clear/Delete, 0, Forgot PIN). Minimum touch target size is `min-h-[48px] min-w-[48px]`.
- **Touch State**: Buttons use `<Pressable>` with visual scale-down (`transform: [{ scale: 0.95 }]`) and color feedback on press.
- **Algerian Phone Normalization**:
  - Acceptable prefixes: `05`, `06`, `07`, `+2135`, `+2136`, `+2137`, and double zeros.
  - Automatically normalize to `0X...` or email format `{phone}@itc.local` during query.
  - Clean out spaces, hyphens, and Arabic numerals (convert `٠١٢٣` to `0123`).
- **Error Handlers (Arabic)**:
  - Incorrect PIN: "رمز الدخول غير صحيح. يرجى المحاولة مجدداً."
  - Network Down: "لا يمكن الاتصال بالخادم. يرجى التحقق من شبكة الإنترنت."
  - Suspended Account: "الحساب غير نشط. يرجى التواصل مع الإدارة."
  - Rate Limited: "محاولات كثيرة خاطئة. تم قفل الحساب مؤقتاً."
- **Forgot PIN Helper**: A WhatsApp link that generates a pre-formatted message: `"مرحباً، لقد نسيت رمز الدخول الخاص بي لهاتف: [Phone Number]"` sent to the school's secretary.

### 5. Session Routing & useLogout Hook
- **Splash Screen Guard**: Keep splash screen visible (`SplashScreen.preventAutoHideAsync()`) until **both** fonts are loaded and `supabase.auth.getSession()` resolves. This eliminates auth-routing flash.
- **useLogout() Hook**: Shared hook exposed across portals. Deletes token cache in SecureStore, executes `supabase.auth.signOut()`, and resets router state back to `/login` to ensure no stale tokens are cached.

### 6. Claude's Discretion
- Dark mode theme color parameters (Tailwind v4 tokens).
- Custom layout animations for transition pages.

</decisions>

<canonical_refs>
## Canonical References

### Project References
- `ITC.md` — Original paper ledger inputs, weekly slots, class pricing schemas, and roles.
- `.planning/PROJECT.md` — Option A auth architecture constraints, soft-delete parameters, currency handling.
- `supabase/functions.sql` — Secure RPC user creation routines.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None (greenfield frontend mobile app).

### Established Patterns
- Supabase triggers are already deployed inside public schema to capture `public.users` syncing automatically when auth accounts are created.

### Integration Points
- Supabase client initialization script `itc-mobile/src/lib/supabase.ts` connects to `https://iozwrcoztnkgblvitebz.supabase.co` using publishable keys.

</code_context>

<deferred>
## Deferred Ideas
- Portal screen components (GlassCard, StatusBadge, ProgressRing, SearchBar) - deferred to portal design phases.
- Offline caching of student attendance registers - deferred to Phase 6.

</deferred>

---

*Phase: 02-expo-shell-design-system-auth*
*Context gathered: 2026-05-23 (cofounder review adjustments)*
