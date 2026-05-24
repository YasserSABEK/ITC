---
phase: "09"
name: "design-system-rtl-keypad-sync"
created: 2026-05-24
---

# Phase 9: Design System, RTL & Keypad Sync — Context

## Phase Boundary

This phase delivers the core design and branding sync from the mobile app to `itc-web`. It configures the default dark-slate slate-950 visual theme, Cairo typography, right-to-left (RTL) Arabic layout, and custom UI components (GlassCard, StatusBadge, ProgressRing, LoadingSkeleton). It also implements the visual PIN keypad for passwordless authentication on the Next.js login screen.

## Decisions

- **Dark Slate Background Theme (`DSYN-01`)**:
  - `itc-web` will use Tailwind CSS v4 variables configured in `src/app/globals.css`.
  - The default base background will be `slate-950` (`#020617`), corresponding to the mobile app's dark navy HSL background.
  - Core theme colors mapping:
    - **Background**: `slate-950` (`#020617`)
    - **Card/Surface**: `hsla(217.2, 32.6%, 17.5%, 0.7)` (slate-800/70 glassmorphism)
    - **Primary Accent**: `hsl(217.2, 91.2%, 59.8%)` (electric blue `#3b82f6` / `#2563eb`)
    - **Secondary Accent**: `hsl(47.9, 95.8%, 53.1%)` (glowing gold `#eab308`)
    - **Border**: `hsla(217.2, 32.6%, 80.0%, 0.15)`
  - Standard scrollbar, text color (`slate-100` by default), and selection highlights will be configured for dark mode.

- **Cairo Typography and RTL Layout (`DSYN-02`)**:
  - The google `Cairo` font is already imported in Next.js `layout.tsx` and mapped to `var(--font-cairo)`. We will ensure it is configured as the primary `font-sans` in `globals.css` and applied globally.
  - The root `html` tag will have `dir="rtl"` and `lang="ar"` to enable right-to-left layout direction.
  - Latin numbers and schedules will fall back to `Inter` or standard system sans-serif for optimal tabular rendering.

- **Premium Glassmorphic and Status Components (`DSYN-03`)**:
  - We will build 4 premium, accessible React components in `src/components/ui/`:
    1. **GlassCard**: High-fidelity glassmorphic container using backdrop filter effects (`backdrop-blur-md bg-slate-900/60 border border-slate-800/80 shadow-2xl`).
    2. **StatusBadge**: Displays student warning categories (`success` [حاضر], `warning` [تنبيه الحصة 7], `danger` [غائب/يجب الدفع], `neutral`) with appropriate HSL background/text layers matching the mobile look.
    3. **ProgressRing**: SVG-based radial progress indicator displaying completed student sessions (e.g. `6 / 8` sessions, showing 75% filled ring).
    4. **LoadingSkeleton**: Responsive pulsing skeleton elements using Tailwind's keyframe animations (`animate-pulse`).

- **Visual PIN Login & Auth Keypad (`DSYN-04`)**:
  - We will create a full `PinKeypad` web component in `src/components/auth/PinKeypad.tsx` that mirrors `itc-mobile/src/components/PinKeypad.tsx`.
  - It will display a grid of round numeric keys `1-9`, `C` (Clear), `0`, and `⌫` (Backspace).
  - The login interface at `src/app/login/page.tsx` will display a phone number input, followed by 6 visual secure PIN slots.
  - **Phone-to-Email Mapping & Secure Supabase Auth**:
    - Users input their Algerian phone number (e.g., `0555123456`).
    - The PIN code is a 6-digit numeric password.
    - Since Supabase Auth typically uses email/password, the web app will use the same strategy as the mobile app: mapping the phone number to a dummy email (e.g. `[phone_number]@itc.school`) and signing in using `signInWithPassword` in the Supabase Client.
    - Upon successful login, the session is saved via Next.js middleware and secure HTTP cookies/local storage.

## Canonical References

### Design & Branding Specifications
- `.planning/UI-SPEC.md` — Core design system tokens, typography scales, HSL values, and screen layouts.
- `itc-mobile/src/components/PinKeypad.tsx` — Reference mobile PinKeypad implementation.
- `itc-mobile/src/components/GlassCard.tsx` — Reference mobile GlassCard implementation.
- `itc-mobile/src/components/StatusBadge.tsx` — Reference mobile StatusBadge implementation.
- `itc-mobile/src/components/ProgressRing.tsx` — Reference mobile ProgressRing implementation.

## Existing Code Insights

### Reusable Assets
- `src/app/globals.css` — Standard Tailwind configuration to be updated.
- `src/app/layout.tsx` — Main HTML document structure including `Cairo` configuration.

### Established Patterns
- We use Tailwind CSS v4 in Next.js 16 (`itc-web`).
- RTL utilities (`rtl:` or Tailwind's modern physical/logical styling `ps-`, `pe-`, `start-`, `end-`) should be used strictly to handle direction-agnostic positioning.

## Specific Ideas

- **Keypad Tactile Feedback / Web Hover**:
  - Tapping/clicking keys on the keypad should have active scaling/opacity transitions (`active:scale-95 hover:bg-slate-800/80 transition-all duration-150`).
- **Secure PIN Dots Animation**:
  - The PIN dots should animate (scale up slightly) when filled, providing strong visual feedback to the receptionist or teacher logging in.

## Deferred Ideas

- **Biometrics / Face ID Integration**:
  - Deferred for native app updates only; web will stick strictly to PIN and phone login.
