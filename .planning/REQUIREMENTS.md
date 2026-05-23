# Requirements: ITC School Management Mobile App

**Defined:** 2026-05-23
**Last updated:** 2026-05-23 — CTO audit rewrite
**Core Value:** Replace physical ledgers and attendance sheets with a mobile-first interface for tracking attendance, payments, and teacher payouts.

## v1 Requirements

### Database & Backend (BACK)

- [ ] **BACK-01**: Table structures for `users` (roles: superadmin, secretary, teacher, student), `subjects`, `classes`, `rooms`, `timetable_slots`, `student_classes` (enrollment junction), `student_subscriptions`, `attendance_logs`, `teacher_payouts`, and `payments` (cash ledger).
- [ ] **BACK-02**: PostgreSQL trigger on `attendance_logs` INSERT — decrements `sessions_remaining` on the oldest active subscription for that student+class, marks subscription as `completed` if count hits 0, and creates an unpaid `teacher_payouts` row.
- [ ] **BACK-03**: PostgreSQL trigger on `attendance_logs` DELETE (undo) — increments `sessions_remaining` on the matching subscription, reverts `completed` status if applicable, and deletes the corresponding unpaid `teacher_payouts` row (raises error if payout already marked as paid).
- [ ] **BACK-04**: Secure `create_user_by_admin` RPC function allowing admins/secretaries to create user accounts without side-effecting their own authentication session.
- [ ] **BACK-05**: `subjects` table with subject names (English, French, Mathematics, etc.) referenced by `classes` and `payments`.
- [ ] **BACK-06**: `student_classes` enrollment junction table supporting many-to-many student–class relationships.
- [ ] **BACK-07**: Row-Level Security (RLS) policies restricting data access by role: teachers see only their assigned classes, students see only their own data, secretaries see all students, admins see everything.
- [ ] **BACK-08**: Custom `login_user_with_pin` RPC that validates phone + hashed PIN and returns user data (id, role, name) without using Supabase Auth email/password flow.

### Authentication (AUTH)

- [ ] **AUTH-01**: Users log in using their phone number and 6-digit PIN code via a custom keypad interface.
- [ ] **AUTH-02**: Login session persists across app close/reopen using Expo SecureStore.
- [ ] **AUTH-03**: After successful login, users are automatically routed to their role-based portal (Admin → Admin Dashboard, Secretary → Secretary Portal, Teacher → Teacher Portal, Student → Student Dashboard).
- [ ] **AUTH-04**: Users can log out from any screen, clearing the stored session.
- [ ] **AUTH-05**: First app launch shows a branded splash screen before the login keypad.

### Shared Components (COMP)

- [ ] **COMP-01**: Reusable component library: GlassCard, StatusBadge (green/orange/red), BottomSheet, SearchBar, ProgressRing (sessions remaining), BottomNav (role-specific tabs), EmptyState, ErrorBanner, LoadingSkeleton.
- [ ] **COMP-02**: All interactive elements meet 48×48px minimum touch target size.
- [ ] **COMP-03**: Consistent RTL layout with Cairo font across all screens.

### Admin Portal (ADMN)

- [ ] **ADMN-01**: Admin can view overview statistics: total active students, total teachers, weekly attendance count, daily and monthly cash register totals.
- [ ] **ADMN-02**: Admin can view the full weekly timetable matrix (Rooms × Time Slots grid) showing which teacher/class occupies each cell.
- [ ] **ADMN-03**: Admin can view, add, edit, and deactivate teacher and secretary accounts.
- [ ] **ADMN-04**: Admin can create and manage subjects (English, French, Mathematics, etc.).
- [ ] **ADMN-05**: Admin can create and manage classes: assign a teacher, subject, and level/group name.
- [ ] **ADMN-06**: Admin can build the weekly timetable: assign a class to a room and time slot for a specific day.
- [ ] **ADMN-07**: Admin can view all pending teacher payouts, flagged with the "Yellow Highlighter" marker.
- [ ] **ADMN-08**: Admin can mark a teacher payout as "Paid" (Yellow Highlighter toggle), recording the payment timestamp and locking the record.

### Secretary Portal (SECR)

- [ ] **SECR-01**: Secretary can search the full student directory by name or phone number with instant filter-as-you-type.
- [ ] **SECR-02**: Secretary can register new students inline: name, phone, class assignment, and auto-generated 6-digit PIN.
- [ ] **SECR-03**: Secretary can enroll a student into one or more classes (creating `student_classes` junction records).
- [ ] **SECR-04**: Secretary can record a cash payment: select student, select class/subject, enter amount paid, creating a new 8-session subscription and a `payments` ledger entry.
- [ ] **SECR-05**: Secretary can view the daily cash ledger: list of today's payments with student name, subject, amount, and a running daily total.
- [ ] **SECR-06**: Secretary can share a payment receipt via WhatsApp (text format with student name, amount, date, class).
- [ ] **SECR-07**: Secretary can view the daily master timetable to know who is teaching in which room.

### Teacher Portal (TEAC)

- [ ] **TEAC-01**: Teacher can view a list of all classes assigned to them (class name, subject, level).
- [ ] **TEAC-02**: Teacher can view their personal weekly timetable (day, time slot, room).
- [ ] **TEAC-03**: Teacher can open a class and see the active student roster with each student's session progress (e.g., 5/8).
- [ ] **TEAC-04**: Teacher can mark a student as Present or Absent for the current session, triggering the attendance INSERT and subscription decrement.
- [ ] **TEAC-05**: Teacher can undo/delete an attendance mark within 5 seconds via an undo toast, triggering the attendance DELETE and subscription increment.
- [ ] **TEAC-06**: Teacher can see which students have a "Payment Required" status (subscription completed, red indicator).

### Student Portal (STUD)

- [ ] **STUD-01**: Student can view their personalized weekly timetable (day, time, room, teacher name).
- [ ] **STUD-02**: Student can view their active subscription: a visual progress ring showing sessions completed out of 8, with remaining count.
- [ ] **STUD-03**: Student receives a prominent warning banner when remaining sessions drop to 1 or 0, directing them to the front desk.
- [ ] **STUD-04**: Student can view their payment history: date, amount, class/subject.

---

## v2 Requirements (Deferred Scope)

### Notifications (NOTF)
- **NOTF-01**: Push notification to students/parents when a new subscription is recorded.
- **NOTF-02**: Push notification when remaining session count hits 0 or 1.
- **NOTF-03**: Push notification to teachers reminding them to mark attendance.

### Offline Mode (OFFL)
- **OFFL-01**: Attendance marks saved locally when offline, synced when connectivity restores.

### iOS Support (IOS)
- **IOS-01**: Build and distribute iOS version via TestFlight.

### Receipt Printing (RECP)
- **RECP-01**: Bluetooth thermal receipt printer support for payment slips.

---

## Out of Scope

| Feature | Reason |
|---------|--------|
| Online payment gateway (Stripe/PayPal) | School functions on cash-only payments locally |
| In-app direct messenger | WhatsApp/Telegram groups already suffice |
| Student grade reports / quizzes | App focuses strictly on logistics: attendance, timetables, cash flow |
| Advanced analytics / reports | Deferred; basic stats in Admin portal are sufficient for v1 |

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| BACK-01 | Phase 1 | Pending |
| BACK-02 | Phase 1 | Pending |
| BACK-03 | Phase 1 | Pending |
| BACK-04 | Phase 1 | Pending |
| BACK-05 | Phase 1 | Pending |
| BACK-06 | Phase 1 | Pending |
| BACK-07 | Phase 1 | Pending |
| BACK-08 | Phase 1 | Pending |
| AUTH-01 | Phase 2 | Pending |
| AUTH-02 | Phase 2 | Pending |
| AUTH-03 | Phase 2 | Pending |
| AUTH-04 | Phase 2 | Pending |
| AUTH-05 | Phase 2 | Pending |
| COMP-01 | Phase 2 | Pending |
| COMP-02 | Phase 2 | Pending |
| COMP-03 | Phase 2 | Pending |
| ADMN-01 | Phase 3 | Pending |
| ADMN-02 | Phase 3 | Pending |
| ADMN-03 | Phase 3 | Pending |
| ADMN-04 | Phase 3 | Pending |
| ADMN-05 | Phase 3 | Pending |
| ADMN-06 | Phase 3 | Pending |
| ADMN-07 | Phase 3 | Pending |
| ADMN-08 | Phase 3 | Pending |
| SECR-01 | Phase 4 | Pending |
| SECR-02 | Phase 4 | Pending |
| SECR-03 | Phase 4 | Pending |
| SECR-04 | Phase 4 | Pending |
| SECR-05 | Phase 4 | Pending |
| SECR-06 | Phase 4 | Pending |
| SECR-07 | Phase 4 | Pending |
| TEAC-01 | Phase 5 | Pending |
| TEAC-02 | Phase 5 | Pending |
| TEAC-03 | Phase 5 | Pending |
| TEAC-04 | Phase 5 | Pending |
| TEAC-05 | Phase 5 | Pending |
| TEAC-06 | Phase 5 | Pending |
| STUD-01 | Phase 6 | Pending |
| STUD-02 | Phase 6 | Pending |
| STUD-03 | Phase 6 | Pending |
| STUD-04 | Phase 6 | Pending |

**Coverage:**
- v1 requirements: 40 total
- Mapped to phases: 40
- Unmapped: 0 ✓

---
*Requirements defined: 2026-05-23*
*Last updated: 2026-05-23 — CTO audit rewrite*
