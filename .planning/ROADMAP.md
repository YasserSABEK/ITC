# Roadmap: ITC School Management Web Sync & PWA

## Overview

Upgrade the existing Next.js web application (`itc-web`) to be 100% PWA-ready for iOS, syncing the exact features, styling, visual PIN keypad, and offline capabilities built in the mobile application.

**Architecture:** PWA Shell & Service Worker → Design Tokens & Cairo Typography → Admin Web Portals → Secretary Cashier → Teacher Roster & Attendance → Real-time Synced Channels.

---

## Phases

### Milestone 1.0 (Core Mobile App - Completed)
- [x] **Phase 1: Database Schema & Triggers** — PostgreSQL tables, triggers, RPCs, RLS policies, and seed data on Supabase.
- [x] **Phase 2: Expo Shell, Design System & Auth** — Bootstrap Expo project, shared component library, Cairo/RTL, bottom navigation, PIN login.
- [x] **Phase 3: Admin Portal (CRUD)** — Create rooms, subjects, teachers, classes, build weekly timetable, teacher payout management.
- [x] **Phase 4: Secretary Portal** — Student registration, enrollment, cash payments, daily ledger, WhatsApp receipts.
- [x] **Phase 5: Teacher Portal** — Class list, weekly timetable, attendance matrix (S1–S8), undo action.
- [x] **Phase 6: Student Portal** — Session credit dashboard, weekly timetable, payment history.
- [x] **Phase 7: Polish, Testing & Distribution** — Error/empty/loading states, end-to-end testing, EAS Build, APK distribution.

### Milestone 2.0 (Web Sync & PWA - Active)
- [x] **Phase 8: PWA Config & iOS Support** — Configure Web App Manifest, Service Worker caching, and iOS home-screen meta tags in Next.js. (completed 2026-05-24)
- [x] **Phase 9: Design System, RTL & Keypad Sync** — Sync dark-mode theme, HSL color tokens, Cairo font, and build the visual PIN Login keypad. (completed 2026-05-24)
- [x] **Phase 10: Admin Web Workspace & Payouts** — Secure teacher creation actions, class timetable builders, and Yellow Highlighter payouts. (completed 2026-05-24)
- [x] **Phase 11: Secretary Cashier & Quick-Renew** — Student directories, cash payments, daily ledgers, WhatsApp receipts, and 1-click Quick Renew. (completed 2026-05-24)
- [x] **Phase 12: Teacher Roster & Attendance Undo** — Responsive weekly schedule, Cairo roster with Warn/Expired status badges, present/absent logs, and 5s Undo Toast. (completed 2026-05-24)
- [x] **Phase 13: Real-Time Sync & Verification** — Implement client-side Supabase Realtime channel subscriptions and run E2E fire drill validation. (completed 2026-05-24)

---

## Phase Details (Milestone 2.0)

### Phase 8: PWA Config & iOS Support
**Goal**: Configure `itc-web` to be 100% PWA-ready for standalone iOS Safari installation.
**Depends on**: Nothing (Milestone 2.0 foundational start)
**Requirements**: PWA-01, PWA-02, PWA-03, PWA-04
**Success Criteria**:
  1. `manifest.ts` exists and resolves valid JSON at `/manifest.json` on local build server.
  2. `sw.js` registers and caches static assets locally.
  3. iOS Apple meta tags in `layout.tsx` allow "Add to Home Screen" to open as a standalone app.
**Plans**: 1 plan
- [ ] 08-01: Build Next.js PWA manifest, service worker caching, and configure iOS Safari metadata.

### Phase 9: Design System, RTL & Keypad Sync
**Goal**: Bring the premium, dark-slate visual identity and custom authentication flow of the mobile app to `itc-web`.
**Depends on**: Phase 8
**Requirements**: DSYN-01, DSYN-02, DSYN-03, DSYN-04
**Success Criteria**:
  1. Tailwind CSS is configured for dark-theme slate-950 by default.
  2. Cairo font is loaded and RTL direction is active.
  3. Reusable components (GlassCard, StatusBadge, ProgressRing, LoadingSkeleton) match mobile styling.
  4. Login screen renders the custom orange visual PIN keypad.
**Plans**: 2 plans
- [x] 09-01: Integrate dark-slate Tailwind theme, Cairo RTL, and reusable glassmorphic components.
- [x] 09-02: Implement visual PIN Login keypad component with phone-to-email auth mapping.

### Phase 10: Admin Web Workspace & Payouts
**Goal**: Set up the full administrative database CRUD and payment management on the web.
**Depends on**: Phase 9
**Requirements**: ADMW-01, ADMW-02, ADMW-03, ADMW-04
**Success Criteria**:
  1. Admin can add a teacher via server action without getting logged out (Admin Auth API).
  2. Admin can create classes and allocate them to rooms/slots in a weekly timetable view.
  3. Admin can view pending teacher payouts and mark them as Paid with the Yellow Highlighter toggle.
**Plans**: 2 plans
- [ ] 10-01: Admin user & class management — create teacher accounts, subjects, and build rooms/timetable grid.
- [ ] 10-02: Admin payout workspace — yellow highlighter payout settlement ledger.

### Phase 11: Secretary Cashier & Quick-Renew
**Goal**: Sync the front-desk inflow cashier tools.
**Depends on**: Phase 10
**Requirements**: SECW-01, SECW-02, SECW-03, SECW-04, SECW-05
**Success Criteria**:
  1. Secretary can search student directory with instant filtering and register new students inline.
  2. Secretary can record cash payments to start an 8-session subscription and view running register totals.
  3. Expired subscriptions highlight in red and provide a 1-click Quick Renew button.
  4. Secretary can generate a WhatsApp share link receipt.
**Plans**: 2 plans
- [x] 11-01: Student directory, inline registration modal, and quick renew button.
- [x] 11-02: Cash payment entry, running ledger view, and WhatsApp receipt generator.

### Phase 12: Teacher Roster & Attendance Undo
**Goal**: Sync the mobile teacher tools to the web app for teachers using iPads or laptops.
**Depends on**: Phase 11
**Requirements**: TEAW-01, TEAW-02, TEAW-03, TEAW-04
**Success Criteria**:
  1. Teacher sees assigned class list and personal weekly schedule.
  2. Roster displays students with color-coded warning/expired badges (Green > 1, Yellow = 1, Red = 0 sessions).
  3. Tapping present/absent logs attendance, and an Undo toast allows reversion within 5 seconds.
**Plans**: 2 plans
- [ ] 12-01: Teacher schedule list and interactive student roster with session warning status badges.
- [ ] 12-02: Attendance click log action with 5-second dynamic Undo Toast trigger.

### Phase 13: Real-Time Sync & Verification
**Goal**: Bind both apps together with live Supabase Realtime updates and run final end-to-end sandbox validation.
**Depends on**: Phase 12
**Requirements**: RTSY-01
**Success Criteria**:
  1. Changing attendance on mobile immediately updates the secretary's student subscription status on the web in real-time.
  2. Registering a payment on the web instantly turns the student badge to green on the teacher's mobile roster view.
  3. Sandbox fire-drill verifies all database rollbacks and payout calculations work flawlessly across both apps.
**Plans**: 1 plan
- [ ] 13-01: Real-time Supabase channels implementation and end-to-end sandbox fire drill validation.

---

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| Phase 8: PWA Config & iOS Support | 1/1 | Complete | 2026-05-24 |
| Phase 9: Design System, RTL & Keypad Sync | 2/2 | Complete | 2026-05-24 |
| Phase 10: Admin Web Workspace & Payouts | 2/2 | Complete | 2026-05-24 |
| Phase 11: Secretary Cashier & Quick-Renew | 2/2 | Complete | 2026-05-24 |
| Phase 12: Teacher Roster & Attendance Undo | 2/2 | Complete | 2026-05-24 |
| Phase 13: Real-Time Sync & Verification | 1/1 | Complete | 2026-05-24 |

---
*Roadmap defined: 2026-05-24*
*Last updated: 2026-05-24 — Milestone 2.0 Web Sync & PWA completed*
