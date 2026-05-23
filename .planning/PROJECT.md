# ITC School Management Mobile App

## What This Is

A premium, easy-to-use, and visually stunning mobile application built with Expo (React Native) and Supabase to streamline school management for ITC. The application is localized in Arabic (RTL, Cairo font) and replaces a physical front desk ledger with role-based mobile portals for Admin, Secretary, Teachers, and Students/Parents.

## Core Value

Provide a simple, mobile-first interface for tracking student attendance and managing tuition payments on the go.

## Requirements

### Validated

(None yet — greenfield rebuild from scratch)

### Active

- [ ] **Auth Strategy**: Phone-number and 6-digit PIN-code authentication across four roles (Admin, Secretary, Teacher, Student).
- [ ] **Splash & Landing**: A vibrating, beautifully branded entry landing screen linking to all 4 portals.
- [ ] **Teacher Portal**:
  - [ ] View assigned classes list.
  - [ ] View teacher's weekly timetable.
  - [ ] View student attendance sheet for any class.
  - [ ] Mark attendance (Present/Absent check-in buttons) and support "Undo" action.
- [ ] **Student Portal**:
  - [ ] View personal weekly timetable.
  - [ ] View active subscription status and number of sessions remaining.
- [ ] **Secretary Portal**:
  - [ ] View, search, and register new students.
  - [ ] Record cash payments (subscriptions) for classes (8-session blocks).
  - [ ] View daily cash register totals and active subscription log.
- [ ] **Admin Portal**:
  - [ ] View all teachers, students, classes, and schedules.
  - [ ] View full weekly timetable matrix.
  - [ ] Monitor cashier totals (daily and monthly inflows).
  - [ ] Monitor pending teacher payouts with yellow-marker validation status.
- [ ] **Supabase Backend Rebuild**:
  - [ ] Schema mapping for `users`, `classes`, `student_subscriptions`, `attendance_logs`, `teacher_payouts`, `rooms`.
  - [ ] PostgreSQL triggers to automatically decrement sessions and create teacher payouts when attendance is marked, with rollback support when attendance is undone.

### Out of Scope

- **Online Credit Card Payments**: Excluded because all tuition transactions are conducted in manual cash at the school's front desk.
- **Advanced Gradebooks**: Out of scope for this milestone; keeping focus on attendance, payments, and payouts.
- **Real-time In-app Chat**: External messaging platforms (e.g., WhatsApp, Telegram) will be used for notifications and group chats.

## Context

- **Locale & Accessibility**: Right-to-Left (RTL) text direction is default. Use Arabic language labels exclusively for the user-facing app screens, utilizing the Cairo font.
- **Form Factor**: Primarily mobile phones (Android and iOS). The UX must be optimized for single-hand touch interaction, large icons, and big click targets.

## Constraints

- **Tech Stack**: Expo (React Native), Supabase backend, Tailwind CSS / NativeWind styling, Cairo font.
- **Authentication**: Simple PIN-based validation to avoid email management complexity for children and teachers.
- **Hosting/Infrastructure**: Needs to work with standard Supabase project tier.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| React Native / Expo | Pivot from web platform to ensure true offline-capable native app feel and home screen presence for students and teachers | — Pending |
| PIN/Phone Auth | Avoids the friction of email validation and password resets | — Pending |

---
*Last updated: 2026-05-23 after initialization*
