# Requirements: ITC School Management Web Sync & PWA

**Defined:** 2026-05-24 **Last updated:** 2026-05-24 — Milestone 2.0
Initialization **Core Value:** Upgrade the existing Next.js web application
(`itc-web`) to be 100% PWA-ready for iOS, syncing the exact features, styling,
visual PIN keypad, and offline capabilities built in the mobile application.

## v2 Requirements

### PWA Readiness (PWA)

- [ ] **PWA-01**: Web App Manifest (`src/app/manifest.ts`) defining standalone
      display, slate-950 background, orange-600 theme color, and PWA icons.
- [ ] **PWA-02**: Service Worker (`public/sw.js`) caching core shell static
      assets and custom fonts.
- [ ] **PWA-03**: Service Worker Registration script loaded inside root layout
      `RootLayout` client-side `useEffect`.
- [ ] **PWA-04**: Apple mobile-web-app configuration inside the root layout meta
      definition to ensure seamless standalone iOS installation.

### Design System & Theme Alignment (DSYN)

- [ ] **DSYN-01**: Dark-mode configuration on Tailwind CSS (`globals.css`) to
      match the mobile app's slate-950 background and HSL variables.
- [ ] **DSYN-02**: Cairo Arabic font loading and root `html` tag Right-to-Left
      (dir="rtl") configuration.
- [ ] **DSYN-03**: Premium Web Component implementations: GlassCard, StatusBadge
      (success/warning/danger), ProgressRing (sessions completed count), and
      LoadingSkeleton.
- [ ] **DSYN-04**: Visual PIN Login custom keypad matching `PinKeypad.tsx` to
      handle authentication securely with phone-to-email mapping.

### Admin Web Portal (ADMW)

- [ ] **ADMW-01**: Server Action `createTeacher` leveraging Supabase Admin Auth
      (service role) to bypass auto-login during teacher account creation.
- [ ] **ADMW-02**: Add Class Workspace allowing admins to assign a teacher,
      subject, level, day, start/end time, and room.
- [ ] **ADMW-03**: Timetable workspace rendering the full weekly matrix of rooms
      × time slots.
- [ ] **ADMW-04**: Teacher Payout vault with the "Yellow Highlighter" toggle to
      settle pending 1500 DA cycles, including a **visual breakdown showing
      exactly which 8 dates** the teacher taught to generate the payout.

### Secretary Web Portal (SECW)

- [ ] **SECW-01**: Student directory with instant search and inline registration
      modal (auto PIN creation).
- [ ] **SECW-02**: Cash payment registry creating a new `payments` ledger
      transaction and a fresh 8-session subscription.
- [ ] **SECW-03**: Daily ledger displaying today's cash transactions with a live
      running sum.
- [ ] **SECW-04**: WhatsApp share generator for standard payment receipts.
- [ ] **SECW-05**: "Quick Renew" button on expired student subscriptions to
      auto-fill payment parameters.

### Teacher Web Portal (TEAW)

- [ ] **TEAW-01**: Assigned class timetable list displaying upcoming sessions.
- [ ] **TEAW-02**: Interactive class roster with color-coded warning/expired
      badges (Green > 1, Yellow = 1, Red = 0 sessions).
- [ ] **TEAW-03**: Present/Absent click actions to insert attendance logs and
      decrement student session count.
- [ ] **TEAW-04**: 5-second Undo Toast allowing teachers to delete attendance
      logs and restore session counts.

### Real-Time Synchronization (RTSY)

- [ ] **RTSY-01**: Supabase Realtime Channel client-side subscriptions on the
      secretary cash register and teacher class roster to reflect updates on the
      fly without page refresh.

---

## Traceability

| Requirement | Phase    | Status  |
| ----------- | -------- | ------- |
| PWA-01      | Phase 8  | Pending |
| PWA-02      | Phase 8  | Pending |
| PWA-03      | Phase 8  | Pending |
| PWA-04      | Phase 8  | Pending |
| DSYN-01     | Phase 9  | Pending |
| DSYN-02     | Phase 9  | Pending |
| DSYN-03     | Phase 9  | Pending |
| DSYN-04     | Phase 9  | Pending |
| ADMW-01     | Phase 10 | Pending |
| ADMW-02     | Phase 10 | Pending |
| ADMW-03     | Phase 10 | Pending |
| ADMW-04     | Phase 10 | Pending |
| SECW-01     | Phase 11 | Pending |
| SECW-02     | Phase 11 | Pending |
| SECW-03     | Phase 11 | Pending |
| SECW-04     | Phase 11 | Pending |
| SECW-05     | Phase 11 | Pending |
| TEAW-01     | Phase 12 | Pending |
| TEAW-02     | Phase 12 | Pending |
| TEAW-03     | Phase 12 | Pending |
| TEAW-04     | Phase 12 | Pending |
| RTSY-01     | Phase 13 | Pending |

**Coverage:**

- v2 requirements: 22 total
- Mapped to phases: 22
- Unmapped: 0 ✓
