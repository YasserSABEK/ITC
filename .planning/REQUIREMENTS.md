# Requirements: ITC School Management Mobile App

**Defined:** 2026-05-23
**Core Value:** Provide a simple, mobile-first interface for tracking student attendance and managing tuition payments on the go.

## v1 Requirements

### Authentication (AUTH)

- [ ] **AUTH-01**: Users can log in using their phone number and 6-digit PIN code.
- [ ] **AUTH-02**: Login session persists across app close and re-opens (stored locally in secure storage).
- [ ] **AUTH-03**: Users are routed to their respective role-based dashboard (Admin, Secretary, Teacher, Student) immediately after successful authentication.
- [ ] **AUTH-04**: Users can log out of their session from any dashboard screen, resetting the stored login state.

### Teacher Portal (TEAC)

- [ ] **TEAC-01**: Teachers can view a list of all classes (subjects & level groups) assigned to them.
- [ ] **TEAC-02**: Teachers can view their weekly timetable schedule (days, slots, classrooms).
- [ ] **TEAC-03**: Teachers can open a class session to view the active student roster (full names and subscription status).
- [ ] **TEAC-04**: Teachers can mark a student as Present or Absent for a class session.
- [ ] **TEAC-05**: Teachers can undo/delete an attendance log for the current session to correct entry mistakes.

### Student Portal (STUD)

- [ ] **STUD-01**: Students/Parents can view their personalized weekly timetable showing subjects, timings, and classrooms.
- [ ] **STUD-02**: Students can view their active subscription info, including paid amount and the remaining number of lessons in their current 8-session block.
- [ ] **STUD-03**: Students receive a prominent warning indicator when their remaining lessons count drops to 1 or 0 (indicating renewal is due).

### Secretary Portal (SECR)

- [ ] **SECR-01**: Secretaries can search the full student directory by name or phone number.
- [ ] **SECR-02**: Secretaries can register new students inline (creating name, phone, and default 6-digit PIN).
- [ ] **SECR-03**: Secretaries can record cash payments by selecting a student, class, and inputting the amount paid to start/renew an 8-session block.
- [ ] **SECR-04**: Secretaries can view a ledger of today's payments (cash inflow) and calculate the daily cash box balance.

### Admin Portal (ADMN)

- [ ] **ADMN-01**: Admins can view complete statistics: total students registered, weekly attendance count, daily/monthly cash register balances.
- [ ] **ADMN-02**: Admins can view the full weekly timetable matrix for all rooms and teacher assignments.
- [ ] **ADMN-03**: Admins can view all teachers and classes.
- [ ] **ADMN-04**: Admins can view all pending payouts for teachers, flagging classes that require payout clearance with a "Yellow Highlighter" mark.
- [ ] **ADMN-05**: Admins can click "Mark as Paid" to highlight a payout record, automatically recording the payout timestamp.

### Database & Triggers Backend (BACK)

- [ ] **BACK-01**: Table structures mapping Users (roles: admin, secretary, teacher, student), Classes, Rooms, Student Subscriptions, Attendance Logs, and Teacher Payouts.
- [ ] **BACK-02**: PostgreSQL trigger on `attendance_logs` insert to decrement `sessions_remaining` on the oldest active subscription for that student/class, setting it to `completed` and spawning a unpaid `teacher_payouts` row if count hits 0.
- [ ] **BACK-03**: PostgreSQL trigger on `attendance_logs` delete (undo) to increment `sessions_remaining` on the matching subscription and delete the corresponding unpaid `teacher_payouts` row.
- [ ] **BACK-04**: Secure `create_user_by_admin` RPC function to allow admins/secretaries to register teachers and students without side-effecting their own authentication session.

---

## v2 Requirements (Deferred Scope)

### Notifications (NOTF)

- **NOTF-01**: Push notifications sent to students/parents when a new subscription is recorded.
- **NOTF-02**: Push notifications sent to students/parents when their remaining lesson count hits 0 or 1.
- **NOTF-03**: Push notification to teachers reminding them to mark attendance at class start.

### Digital Receipt Printing (RECP)

- **RECP-01**: Connect the mobile app via Bluetooth to a thermal receipt printer for instant payment slips.

---

## Out of Scope

| Feature | Reason |
|---------|--------|
| Online payment gateway (Stripe/PayPal) | School functions on cash-only payments locally. |
| In-app direct messenger | Messaging channels (WhatsApp/Telegram groups) already suffice. |
| Student grade reports / quizzes | App is focused strictly on logistics: attendance, timetables, and cash flow. |

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| BACK-01     | Phase 1 | Pending |
| BACK-02     | Phase 1 | Pending |
| BACK-03     | Phase 1 | Pending |
| BACK-04     | Phase 1 | Pending |
| AUTH-01     | Phase 2 | Pending |
| AUTH-02     | Phase 2 | Pending |
| AUTH-03     | Phase 2 | Pending |
| AUTH-04     | Phase 2 | Pending |
| SECR-01     | Phase 3 | Pending |
| SECR-02     | Phase 3 | Pending |
| SECR-03     | Phase 3 | Pending |
| SECR-04     | Phase 3 | Pending |
| TEAC-01     | Phase 4 | Pending |
| TEAC-02     | Phase 4 | Pending |
| TEAC-03     | Phase 4 | Pending |
| TEAC-04     | Phase 4 | Pending |
| TEAC-05     | Phase 4 | Pending |
| STUD-01     | Phase 5 | Pending |
| STUD-02     | Phase 5 | Pending |
| STUD-03     | Phase 5 | Pending |
| ADMN-01     | Phase 6 | Pending |
| ADMN-02     | Phase 6 | Pending |
| ADMN-03     | Phase 6 | Pending |
| ADMN-04     | Phase 6 | Pending |
| ADMN-05     | Phase 6 | Pending |

**Coverage:**
- v1 requirements: 25 total
- Mapped to phases: 25
- Unmapped: 0 ✓

---
*Requirements defined: 2026-05-23*
*Last updated: 2026-05-23 after initial definition*
