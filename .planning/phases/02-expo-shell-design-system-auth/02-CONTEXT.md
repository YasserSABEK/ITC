# Phase 2: Expo Shell, Design System & Auth - Context

**Gathered:** 2026-05-23
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers the mobile frontend application shell using Expo (SDK 52) and Supabase:
1. Bootstrapping the React Native codebase in a new `itc-mobile` folder.
2. Integrating NativeWind v4, Cairo Font, and RTL (Right-to-Left) configuration.
3. Building the shared UI library of premium, reusable components (GlassCard, StatusBadge, BottomSheet, etc.).
4. Designing the tab-based layouts scoped by user roles.
5. Implementing PIN-code authentication screen, SecureStore session management, and role-based redirect routing.

</domain>

<decisions>
## Implementation Decisions

### 1. Project Scaffolding & Setup
- **Directory**: The mobile app will be initialized in a folder named `itc-mobile/` in the workspace root.
- **Expo SDK Version**: SDK 52.
- **Styling**: NativeWind v4 (Tailwind CSS v4 for React Native).
- **Navigation**: Expo Router (file-based navigation).
- **RTL & Localization**: RTL forced by default using `I18nManager.forceRTL(true)` to support native Arabic rendering. Font family defaults to `Cairo`.

### 2. Design System & Custom Fonts
- **Font**: Google Font `Cairo` (Regular, Medium, Bold) loaded asynchronously on splash screen launch via `expo-font` and `expo-splash-screen`.
- **Theme Palette**: Sleek, modern dark mode by default with tailored color codes (glassmorphic dark backgrounds, active emerald green for completed states, orange warning badges for outstanding payments, DZD currency accents).
- **Shared Components**:
  - `GlassCard`: Acrylic blur panel container with subtle border highlights.
  - `StatusBadge`: Dynamic capsule badge (green/orange/gray) for status states.
  - `BottomSheet`: Sliding panel for forms and quick student registration profiles.
  - `SearchBar`: Premium search bar with Arabic placeholder text support.
  - `ProgressRing`: Visual tracker showing session remaining counts (e.g. 5/8 sessions).
  - `EmptyState`: Sleek illustrational panels for empty class/student rosters.
  - `ErrorBanner`: Global network/alert banner.
  - `LoadingSkeleton`: Faded animations for timetable slots and class grids loading state.

### 3. Routing & Tab Structure
The routing structure will enforce file-based boundaries for each user role:
- `/app/login.tsx` - PIN authentication keyboard (6-digit keypad).
- `/app/(admin)` - Tab navigation: `classes` (CRUD), `timetable` (calendar matrix), `teachers` (ledger), `payouts` (Yellow Highlighter).
- `/app/(secretary)` - Tab navigation: `students` (roster), `subscriptions` (new/active payments), `payments` (cash registry logs).
- `/app/(teacher)` - Tab navigation: `classes` (assigned sessions), `attendance` (marking roster), `profile`.
- `/app/(student)` - Tab navigation: `timetable` (personalized schedule), `subscriptions` (remaining sessions & billing).
- `/app/index.tsx` - Root dispatcher checking session status and routing to correct folder.

### 4. Auth & SecureStore Persistence
- **Email Mapping**: Client converts input phone `0555555555` to username-equivalent email `0555555555@itc.local` before sending authentication query to Supabase.
- **PIN Verification**: Keyboard consists of custom keypad buttons. Inputting 6 digits triggers `supabase.auth.signInWithPassword({ email, password })`.
- **Session Locking**: Tokens are stored in Expo `SecureStore`. On app launch, `supabase.auth.getSession()` retrieves stored tokens. The JWT is unpacked using `jwt-decode` to read the role claim (`app_metadata.role`) and redirect user automatically.
- **Logout Action**: Clears tokens from SecureStore, calls `supabase.auth.signOut()`, and resets router state back to `/login`.

### 5. Claude's Discretion
- Spacing guidelines (defaulting to 4px/8px increments).
- Loading skeleton layout templates.
- Toast notifier implementation for authentication feedback.

</decisions>

<canonical_refs>
## Canonical References

### Project References
- `ITC.md` — Original paper ledger inputs, weekly slots, class pricing schemas, and roles.
- `.planning/PROJECT.md` — Option A auth architecture constraints, soft-delete parameters, currency handling.
- `supabase/functions.sql` — Secure RPC user creation routines used to register test accounts.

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
- Offline caching of student attendance registers - deferred to Phase 6.
- Secretary PIN change dashboard - deferred to Phase 4.

</deferred>

---

*Phase: 02-expo-shell-design-system-auth*
*Context gathered: 2026-05-23*
