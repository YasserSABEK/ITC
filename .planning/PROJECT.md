# ITC School Management Mobile App

## Current Milestone: v2.0 Web Sync & PWA Deployment

**Goal:** Upgrade the existing Next.js web application (`itc-web`) to be 100% PWA-ready for iOS, syncing the exact features, styling, visual PIN authentication keypad, and offline capabilities built in the mobile application.

**Target Features:**
1. **PWA Configuration:** Service Worker registration (`sw.js`), native manifest (`manifest.ts`), touch icons, and iOS Safari stand-alone viewport setup.
2. **Design & Token Alignment:** Integrate the mobile app's dark-slate futuristic visual layout, cairo typography, glass cards, and status colors into `itc-web`.
3. **Admin Web Portal CRUD & Payouts:** Complete Teacher Onboarding (bypass auto-login), Class Workspace with weekly schedule matrix, and Payout Yellow Highlighter settlement screen.
4. **Secretary Web Portal:** Dynamic Student Search, Cash Inflow Ledger, WhatsApp receipts, and 1-click Quick Renew for expired subscriptions.
5. **Teacher Web Portal:** Responsive schedule, Cairo student roster with Warn/Expired badges, and 1-click Undo Attendance trigger with trigger rollback.
6. **Real-time Database Sync:** Enable live Supabase Realtime channels to auto-update student badges and payouts on the fly across both web and mobile.

## What This Is

A premium, production-ready mobile application built with **Expo (React Native)** and **Supabase** to digitize the daily operations of ITC — a private language school in Algeria. The app replaces physical ledgers, attendance sheets, and timetable boards with role-based mobile portals for **Admin**, **Secretary**, **Teachers**, and **Students/Parents**.

The application is fully localized in **Arabic (RTL)**, uses the **Cairo** font, and is designed for low-literacy, mobile-first users who need to accomplish tasks in seconds with one hand.

## Core Value

Replace the physical front-desk ledger and paper attendance sheets with a simple, mobile-first interface for tracking student attendance, managing tuition payments, and monitoring teacher payouts — all in the pocket of every stakeholder.

## The Real-World Problem

1. **Secretary** manually writes cash payments in a physical ledger book. Loses track of which students paid and which are overdue.
2. **Teachers** carry paper attendance sheets with 8 columns (S1–S8). When a student completes 8 sessions, the secretary should know — but communication breaks down.
3. **Admin** highlights rows in yellow marker when a teacher has been paid for a student's block. This visual system works but is fragile and non-searchable.
4. **Students/Parents** have no visibility into their own status — they show up and ask "how many sessions do I have left?"

## Business Rules (Non-Negotiable)

- **8-Session Block**: Every subscription is exactly 8 sessions. When sessions_remaining hits 0, the subscription is "completed" and the student must renew.
- **Cash-Only Payments**: No online payments. Secretary records "I received X dinars in cash" — that's it.
- **Teacher Payouts**: When a student's 8-session block completes, a payout record is created for the teacher. Admin marks it as "paid" with the Yellow Highlighter.
- **Undo Attendance**: Teachers can undo a mistaken attendance mark within the same session. This reverses the session decrement and removes any auto-created payout.
- **Subjects**: Classes are organized by subject (English, French, Mathematics). Payments are logged by subject. This is critical for the secretary's daily ledger.

## Context

- **Country**: Algeria
- **Currency**: Algerian Dinar (DZD / دج). Common amounts: 2500, 4000, 600.
- **Locale & Accessibility**: Right-to-Left (RTL) text direction is default. Arabic-only interface using Cairo font. No French or English in the user-facing app.
- **Form Factor**: Primarily Android phones. UX optimized for single-hand touch, large icons, 48px min touch targets.
- **Network**: Assume online-only for v1. Graceful error toasts on network failure. Offline mode deferred to v2.
- **Time Slots**: 1.5-hour blocks: 08:00–09:30, 09:30–11:00, 11:00–12:30, 12:30–14:00, 14:00–15:30, 15:30–17:00, 17:00–18:30, 18:30–20:00.
- **Rooms**: 6 physical rooms: Salle 1 "Kids", Salle 2 "Petit", Salle 3 "Longue", Salle 4 "Bleu", Salle 5 "Bureau", Salle 6 "VIP".
- **Data Migration**: Fresh Supabase project. No data migration from old `itc-web` project.

## Constraints

| Constraint | Value | Rationale |
|-----------|-------|-----------|
| **Runtime** | Expo SDK 52 | Latest stable, required for NativeWind v4 |
| **Styling** | NativeWind v4 (Tailwind CSS) | Utility-first, consistent with web Tailwind knowledge |
| **Navigation** | Expo Router v3 (file-based) | Native deep-linking, tab navigation, automatic back handling |
| **Server State** | TanStack Query (React Query) v5 | Caching, refetching, optimistic updates for Supabase calls |
| **Local State** | Zustand | Lightweight store for auth session, UI preferences |
| **Secure Storage** | expo-secure-store | JWT/session token persistence across app restarts |
| **Backend** | Supabase (PostgreSQL) | Auth RPCs, realtime optional, triggers, RLS |
| **Supabase Region** | Frankfurt (eu-central-1) | Closest to Algeria for latency |
| **Icons** | Lucide React Native | Consistent stroke-width, RTL-friendly |
| **Font** | Cairo (Arabic) + Inter (Latin/Numbers) | High legibility for Arabic + tabular numbers |
| **Min Android** | Android 8.0 (API 26) | Covers 95%+ of Algerian Android devices |
| **Build** | EAS Build (Expo Application Services) | Cloud-built APKs for distribution |

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| React Native / Expo over Next.js web | True native app feel, home screen icon, SecureStore, push notifications in v2 | ✅ Approved |
| **Auth: Supabase Auth with phone→email mapping (Option A)** | Map phone as `{phone}@itc.local` email, PIN as password. Use `signInWithPassword()` for real JWT. RLS works naturally via `auth.uid()`. No service role key in the mobile app. Admin creates auth.users rows via `supabase.auth.admin.createUser()` server-side RPC. | ✅ Approved |
| Expo Router (file-based) over React Navigation | Simpler mental model, automatic deep-linking, tab-based layout matches our portal structure | ✅ Approved |
| TanStack Query for server state | Handles caching, refetching, loading/error states — critical for attendance marking UX | ✅ Approved |
| Admin creates all base data first | Rooms, subjects, teachers, classes, and timetable must exist before secretary or teacher can operate | ✅ Approved |
| Fresh Supabase project (no migration) | Old schema was messy, triggers didn't exist, cleaner to rebuild | ✅ Approved |
| Online-only for v1 | Offline sync is complex, school has WiFi, defer to v2 | ✅ Approved |
| Soft deletes via `is_active` flag | Never hard-delete users/classes. Set `is_active = false`. Prevents cascade orphan issues. | ✅ Approved |
| Timezone: CET (Africa/Algiers) | All date comparisons use `AT TIME ZONE 'Africa/Algiers'`. Supabase stores UTC, app displays CET. | ✅ Approved |
| Pagination: cursor-based, 50 per page | Student lists, payment ledgers use cursor pagination. Prevents UI freeze on 200+ students. | ✅ Approved |

## Supabase Configuration

| Property | Value |
|----------|-------|
| **Project URL** | `https://iozwrcoztnkgblvitebz.supabase.co` |
| **Region** | Frankfurt (eu-central-1) |
| **Anon Key** | Stored in `.env` — never committed to git |
| **Auth Strategy** | Supabase Auth with `{phone}@itc.local` email mapping + PIN as password |
| **PIN Security** | 6-digit, bcrypt-hashed by Supabase Auth internally. Rate limit: 5 failed attempts → 15min lockout (Supabase built-in). |

## Requirements

### Validated
(None yet — greenfield rebuild from scratch)

### Active
See [REQUIREMENTS.md](.planning/REQUIREMENTS.md) for the full traceable list.

### Out of Scope

| Feature | Reason |
|---------|--------|
| Online payment gateway (Stripe/PayPal) | Cash-only payments at the school desk |
| Advanced gradebooks / quizzes | Focus is strictly on logistics: attendance, timetables, and cash flow |
| Real-time in-app chat | WhatsApp/Telegram groups already serve this purpose |
| Offline mode | Deferred to v2; school has WiFi |
| iOS support | Deferred to v2; primary user base is Android |
| Push notifications | Deferred to v2; requires Expo push token infrastructure |

---
*Last updated: 2026-05-23 — CTO audit rewrite*
