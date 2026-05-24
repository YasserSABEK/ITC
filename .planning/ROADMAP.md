# Roadmap: ITC School Management Mobile App

## Overview

Production-ready React Native (Expo) mobile app replacing ITC's physical ledgers, attendance sheets, and timetable boards. Built on Supabase with custom PIN authentication, automated session tracking, and teacher payout management.

**Architecture:** Database-first → Shell & Components → CRUD Portal (Admin) → Operational Portals (Secretary, Teacher, Student) → Polish & Ship.

**Critical insight:** Admin must create the base data (rooms, subjects, teachers, classes, timetable) BEFORE the Secretary or Teacher portals can function. This is why Admin comes as Phase 3, not Phase 6.

## Phases

- [x] **Phase 1: Database Schema & Triggers** — PostgreSQL tables, triggers, RPCs, RLS policies, and seed data on Supabase.
- [x] **Phase 2: Expo Shell, Design System & Auth** — Bootstrap Expo project, shared component library, Cairo/RTL, bottom navigation, PIN login.
- [x] **Phase 3: Admin Portal (CRUD)** — Create rooms, subjects, teachers, classes, build weekly timetable, teacher payout management.
- [x] **Phase 4: Secretary Portal** — Student registration, enrollment, cash payments, daily ledger, WhatsApp receipts.
- [x] **Phase 5: Teacher Portal** — Class list, weekly timetable, attendance matrix (S1–S8), undo action.
- [x] **Phase 6: Student Portal** — Session credit dashboard, weekly timetable, payment history.
- [ ] **Phase 7: Polish, Testing & Distribution** — Error/empty/loading states, end-to-end testing, EAS Build, APK distribution.

---

## Phase Details

### Phase 1: Database Schema & Triggers
**Goal**: Build the complete PostgreSQL backend on a fresh Supabase project — every table, trigger, RPC, RLS policy, and seed record needed for the app to function.
**Depends on**: Nothing (first phase)
**Requirements**: BACK-01, BACK-02, BACK-03, BACK-04, BACK-05, BACK-06, BACK-07, BACK-08
**Success Criteria**:
  1. Tables exist: `users`, `subjects`, `classes`, `rooms`, `timetable_slots`, `student_classes`, `student_subscriptions`, `attendance_logs`, `teacher_payouts`, `payments`.
  2. INSERT on `attendance_logs` decrements `sessions_remaining` on the oldest active subscription for that student+class, marks `completed` at 0, and creates an unpaid `teacher_payouts` row.
  3. DELETE on `attendance_logs` increments `sessions_remaining`, reverts completion status, and removes the unpaid payout (raises error if payout is already paid).
  4. `login_user_with_pin(p_phone, p_pin)` RPC validates credentials using pgcrypto and returns user data.
  5. `create_user_by_admin(...)` RPC creates users without affecting caller's session.
  6. RLS policies enforce role-based access (teacher → own classes, student → own data, secretary → all students, admin → everything).
  7. Seed data includes: 1 superadmin, 1 secretary, 2 teachers, 4 students, 3 subjects, 6 rooms, 4 classes, timetable slots, and 2 active subscriptions.
**Plans**: 3 plans
- [x] 01-01: Create table definitions, extensions, indexes, and foreign keys.
- [x] 01-02: Create trigger functions, attendance insert/delete triggers, and auth RPCs.
- [x] 01-03: Create RLS policies and seed data script.

### Phase 2: Expo Shell, Design System & Auth
**Goal**: Bootstrap the Expo project with shared shell infrastructure — NativeWind styling, Cairo font loading, native RTL configuration in app.json, Expo Router tab layouts, and a robust PIN login screen with a centralized logout hook.
**Depends on**: Phase 1
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, COMP-01, COMP-02, COMP-03
**Success Criteria**:
  1. `npx create-expo-app` project runs on Android/iOS simulator with NativeWind v4, Cairo font, and native RTL enabled via app.json.
  2. Expo Router file-based navigation is configured with tab layouts for each role using built-in `<Tabs>`.
  3. Shared shell components exist: Custom BottomSheet, Global Error Boundary, and Offline Network Banner. Other components are deferred to their portal screens.
  4. PIN login screen authenticates against Supabase Auth using phone-to-email mapping (`{phone}@itc.local` + 6-digit PIN).
  5. Session persists in SecureStore; app auto-routes to correct portal on relaunch without flicker.
  6. Centralized `useLogout()` hook clears SecureStore and returns to login.
**Plans**: 3 plans
- [x] 02-01: Bootstrap Expo project with NativeWind v4, native RTL in app.json, Cairo font, and Expo Router navigation tab shells.
- [x] 02-02: Build visual PIN Login screen with custom keypad, and global shell elements (error boundary, offline banner, custom bottom sheet).
- [x] 02-03: Implement useAuthSession hook, centralized useLogout hook, and Supabase client integration.

### Phase 3: Admin Portal (CRUD)
**Goal**: Give the admin full control to set up the school — create rooms, subjects, manage teacher/secretary accounts, build classes, and construct the weekly timetable grid. Also implement the teacher payout Yellow Highlighter feature.
**Depends on**: Phase 2
**Requirements**: ADMN-01, ADMN-02, ADMN-03, ADMN-04, ADMN-05, ADMN-06, ADMN-07, ADMN-08
**Success Criteria**:
  1. Admin can create/edit/deactivate teacher and secretary accounts via the app.
  2. Admin can create subjects (English, French, Math) and classes (A1, Decibel 4, grp 3) with teacher + subject assignment.
  3. Admin can assign classes to rooms and time slots to build the weekly timetable grid.
  4. Admin views the master timetable as a Rooms × Time Slots matrix.
  5. Admin views school statistics (student count, teacher count, daily/monthly revenue).
  6. Admin can mark teacher payouts as "Paid" with the Yellow Highlighter toggle.
**Plans**: 3 plans
- [ ] 03-01: Admin user management — list, create, edit, deactivate teacher and secretary accounts.
- [ ] 03-02: Admin subject, class, and room management — CRUD for subjects, classes (with teacher/subject assignment), and rooms.
- [ ] 03-03: Admin timetable builder + statistics dashboard + teacher payout management with Yellow Highlighter.

### Phase 4: Secretary Portal
**Goal**: Build the operational cashier features — search students, register new students, enroll them in classes, record cash payments to start 8-session subscriptions, and view the daily cash ledger.
**Depends on**: Phase 3 (classes, subjects, rooms must be created by admin first)
**Requirements**: SECR-01, SECR-02, SECR-03, SECR-04, SECR-05, SECR-06, SECR-07
**Success Criteria**:
  1. Secretary can search students by name/phone with instant filtering.
  2. Secretary can register a new student (name, phone, auto-PIN) and enroll them in classes.
  3. Secretary can record a cash payment → creates a `payments` ledger entry + a new `student_subscriptions` row with 8 sessions.
  4. Daily cash ledger shows today's payments with running total.
  5. Secretary can share a payment receipt via WhatsApp.
  6. Secretary can view the daily timetable.
**Plans**: 3 plans
- [x] 04-00: Payment Transaction RPC and Database Hardening.
- [x] 04-01: Student directory — search, registration, enrollment, and student detail view.
- [x] 04-02: Cash payments — subscription creation, daily ledger, WhatsApp receipt sharing, timetable view.

### Phase 5: Teacher Portal
**Goal**: Give teachers a fast, touch-optimized interface to view their schedule, open class rosters, and mark attendance with instant visual feedback and undo support.
**Depends on**: Phase 4 (students must be enrolled and have active subscriptions)
**Requirements**: TEAC-01, TEAC-02, TEAC-03, TEAC-04, TEAC-05, TEAC-06
**Success Criteria**:
  1. Teacher sees assigned classes with subject and level.
  2. Teacher views personal weekly timetable (day, time slot, room).
  3. Teacher opens class → sees student roster with session progress (5/8) and "Payment Required" badges.
  4. Tapping Present/Absent triggers attendance INSERT and shows undo toast (5 seconds).
  5. Undo reverts the database trigger (subscription increment, payout removal).
**Plans**: 2 plans
- [ ] 05-01: Teacher class list and weekly timetable view.
- [ ] 05-02: Attendance matrix (S1–S8 grid), present/absent marking, undo toast, payment status badges.

### Phase 6: Student Portal
**Goal**: Give students and parents transparent access to their timetable, session credits, and payment history.
**Depends on**: Phase 4 (student accounts and subscriptions must exist)
**Requirements**: STUD-01, STUD-02, STUD-03, STUD-04
**Success Criteria**:
  1. Student sees personalized weekly timetable.
  2. Visual progress ring shows sessions completed (e.g., 5/8) with remaining count.
  3. Warning banner appears when remaining sessions ≤ 1.
  4. Payment history lists past payments with date, amount, and class/subject.
**Plans**: 1 plan
- [x] 06-01: Student dashboard — progress ring, weekly timetable, payment history, warning banner.

### Phase 7: Polish, Testing & Distribution
**Goal**: Harden the app with proper error handling, loading states, empty states, end-to-end testing of all business rules, and produce a distributable APK via EAS Build.
**Depends on**: Phases 3, 4, 5, 6
**Requirements**: (cross-cutting quality requirements)
**Success Criteria**:
  1. Every screen handles: loading (skeleton), empty (illustration + guidance text), and error (toast + retry) states.
  2. Business rule integration tests pass: attendance → decrement → payout chain, undo chain, session completion.
  3. EAS Build produces a signed APK installable on Android devices.
  4. APK distributed to 3+ test users (admin, teacher, student) for UAT.
**Plans**: 3 plans
- [x] 07-01: Polish — loading skeletons, empty states, error handling, edge case fixes across all portals.
- [x] 07-02: EAS Build configuration, APK generation, and test distribution.
- [x] 07-03: Business Integration Tests — mock and DB integration tests for attendance -> decrement -> payout chain.

---

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Database Schema & Triggers | 3/3 | Complete | 2026-05-23 |
| 2. Expo Shell, Design System & Auth | 3/3 | Complete | 2026-05-23 |
| 3. Admin Portal (CRUD) | 4/4 | Complete | 2026-05-23 |
| 4. Secretary Portal | 3/3 | Complete | 2026-05-23 |
| 5. Teacher Portal | 2/2 | Complete | 2026-05-23 |
| 6. Student Portal | 1/1 | Complete | 2026-05-24 |
| 7. Polish, Testing & Distribution | 3/3 | Complete | 2026-05-24 |

---
*Roadmap defined: 2026-05-23*
*Last updated: 2026-05-24 — Phase 7 completed, Milestone 1.0 fully complete!*
