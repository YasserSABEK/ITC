# Roadmap: ITC School Management Mobile App

## Overview

The roadmap describes the transition from a Next.js web application to a fully production-ready, native mobile experience using React Native / Expo. The development is structured in 6 progressive phases, starting with database rebuilding, moving through the role portals (Secretary, Teacher, Student, Admin), and finalizing with full validation.

## Phases

- [ ] **Phase 1: Backend & DB Schema (Supabase)** - Rebuild tables and PostgreSQL triggers for attendance logging and payouts.
- [ ] **Phase 2: Expo Initialization & Auth Shell** - Initialize Expo app, configure NativeWind/Tailwind, and implement PIN-code local authentication.
- [ ] **Phase 3: Secretary Portal** - Implement student registration, payment processing, and cashier daily box.
- [ ] **Phase 4: Teacher Portal** - Implement class assignments, timetables, roster check-in, and undo action.
- [ ] **Phase 5: Student Portal** - Implement personalized timetable viewing and remaining sessions alert card.
- [ ] **Phase 6: Admin Portal** - Implement dashboard metrics, master weekly timetable matrix, and yellow-marker teacher payouts.

---

## Phase Details

### Phase 1: Backend & DB Schema (Supabase)
**Goal**: Recreate a clean database structure in Supabase including the automated attendance decrementing trigger and teacher payout generation.
**Depends on**: Nothing (first phase)
**Requirements**: BACK-01, BACK-02, BACK-03, BACK-04
**Success Criteria**:
  1. The schema tables (`users`, `classes`, `student_subscriptions`, `attendance_logs`, `teacher_payouts`, `rooms`, `student_enrollments`) exist in Supabase.
  2. Inserting an attendance record automatically reduces `sessions_remaining` on the oldest active subscription.
  3. Deleting an attendance record restores the remaining session count and removes the unpaid payout.
  4. The admin user creation RPC bypasses auth state resets.
**Plans**: 1 plan
- [ ] 01-01: Write database schema and deploy migration scripts to Supabase.

### Phase 2: Expo Initialization & Auth Shell
**Goal**: Bootstrap the React Native / Expo project, install NativeWind, and build the login flow with roles.
**Depends on**: Phase 1
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04
**Success Criteria**:
  1. An Expo project is initialized and runs on an Android emulator/device.
  2. A secure storage mechanism remembers the user session.
  3. Users can login using a phone number and 6-digit PIN code.
  4. Users are directed to their correct portal view upon login.
**Plans**: 2 plans
- [ ] 02-01: Bootstrap Expo project with NativeWind, Cairo font, and navigation.
- [ ] 02-02: Implement PIN login and session persistence.

### Phase 3: Secretary Portal
**Goal**: Build the cashier management features to search students, create new student accounts, and process payments.
**Depends on**: Phase 2
**Requirements**: SECR-01, SECR-02, SECR-03, SECR-04
**Success Criteria**:
  1. Secretary can search student database.
  2. Secretary can register a student inline.
  3. Secretary can record an 8-session subscription fee.
  4. Daily cash balance matches total today payments.
**Plans**: 2 plans
- [ ] 03-01: Implement student search, directory, and inline registration.
- [ ] 03-02: Implement subscription payments and daily cashier ledger.

### Phase 4: Teacher Portal
**Goal**: Allow teachers to view their timetables, lists of classes, and take attendance logs.
**Depends on**: Phase 2
**Requirements**: TEAC-01, TEAC-02, TEAC-03, TEAC-04, TEAC-05
**Success Criteria**:
  1. Teacher views assigned classes and schedules.
  2. Teacher opens attendance sheet for any active class.
  3. Present/Absent check-ins update local and database states.
  4. "Undo" restores sessions correctly.
**Plans**: 2 plans
- [ ] 04-01: Implement class listings and weekly timetable.
- [ ] 04-02: Implement attendance sheet roster, present/absent triggers, and undo option.

### Phase 5: Student Portal
**Goal**: Give students/parents access to their timetables and lesson credits.
**Depends on**: Phase 2
**Requirements**: STUD-01, STUD-02, STUD-03
**Success Criteria**:
  1. Student views personalized weekly schedule.
  2. Student checks remaining lesson credits.
  3. Warning triggers when credits run low (1 or 0 sessions left).
**Plans**: 1 plan
- [ ] 05-01: Implement student dashboard showing timetable and remaining balance warning card.

### Phase 6: Admin Portal
**Goal**: Admin control dashboard showing stats, weekly timetable matrices, and teacher payouts.
**Depends on**: Phase 2
**Requirements**: ADMN-01, ADMN-02, ADMN-03, ADMN-04, ADMN-05
**Success Criteria**:
  1. Admin views overview statistics.
  2. Admin views master weekly timetable grid.
  3. Admin checks and marks teacher payouts as paid (the Yellow Highlighter).
**Plans**: 2 plans
- [ ] 06-01: Implement admin statistics, master class lists, and full timetable matrix.
- [ ] 06-02: Implement teacher payouts log and "Yellow Highlighter" toggles.

---

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Backend & DB Schema | 0/1 | Not started | - |
| 2. Expo Initialization | 0/2 | Not started | - |
| 3. Secretary Portal | 0/2 | Not started | - |
| 4. Teacher Portal | 0/2 | Not started | - |
| 5. Student Portal | 0/1 | Not started | - |
| 6. Admin Portal | 0/2 | Not started | - |

---
*Roadmap defined: 2026-05-23*
*Last updated: 2026-05-23 after initial definition*
