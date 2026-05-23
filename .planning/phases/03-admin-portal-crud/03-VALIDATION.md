---
phase: 03
slug: admin-portal-crud
status: validated
nyquist_compliant: false
wave_0_complete: true
created: 2026-05-23
audited: 2026-05-23
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Phase executed and validated retroactively. No test framework detected — validation relies on static type checking and manual UI verification.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | TypeScript compiler (static analysis only) |
| **Config file** | `itc-mobile/tsconfig.json` |
| **Quick run command** | `cd itc-mobile && npx tsc --noEmit` |
| **Full suite command** | `cd itc-mobile && npx tsc --noEmit` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd itc-mobile && npx tsc --noEmit`
- **After every plan wave:** Run typecheck and compilation verification
- **Before `/gsd-verify-work`:** Full suite must pass compilation without warnings
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | ADMN-03 | static | `test -f itc-mobile/app/(superadmin)/teachers.tsx && cd itc-mobile && npx tsc --noEmit` | ✅ Yes | ✅ green |
| 03-02-01 | 02 | 1 | ADMN-04, ADMN-05 | static | `test -f itc-mobile/app/(superadmin)/classes.tsx && cd itc-mobile && npx tsc --noEmit` | ✅ Yes | ✅ green |
| 03-03-01 | 03 | 2 | ADMN-02, ADMN-06 | static | `test -f itc-mobile/app/(superadmin)/timetable.tsx && cd itc-mobile && npx tsc --noEmit` | ✅ Yes | ✅ green |
| 03-04-01 | 04 | 2 | ADMN-01, ADMN-07, ADMN-08 | static | `test -f itc-mobile/app/(superadmin)/payouts.tsx && cd itc-mobile && npx tsc --noEmit` | ✅ Yes | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `itc-mobile/tsconfig.json` — type checker rules (strict: true)
- [x] `itc-mobile/package.json` — dependencies configured
- [x] TypeScript compilation passes clean (`npx tsc --noEmit` exits 0)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Phone Normalization | ADMN-03 | String parsing & formatting | Create a teacher. Enter "+213555123456" or "555123456". Verify the DB shows "0555123456" in the local format. |
| Inactive Account Style | ADMN-03 | Visual styling distinction | Toggle active status of a secretary. Verify their list card becomes opaque/greyed out with an "Inactive" status badge. |
| Teacher Edit Flow | ADMN-03 | Full CRUD verification | Open a teacher's edit modal, change their name, save. Verify changes persist on re-open. |
| Subject Cascade Delete Warning | ADMN-04 | FK constraint handling | Try deleting a subject that has active classes. Verify Arabic warning toast appears instead of silent failure. |
| Room Cascade Delete Warning | ADMN-04 | FK constraint handling | Try deleting a room that has timetable slots. Verify Arabic warning toast appears. |
| Class Price Validation | ADMN-05 | Business rule enforcement | Set teacher pay higher than class price. Verify form rejects with Arabic error. |
| Class Active Toggle | ADMN-05 | State transition | Toggle a class's active status. Verify it disappears from teacher dropdowns when inactive. |
| Overlapping Slot Block | ADMN-06 | DB unique constraint handling | Book class A in Room 1 on Sunday at 08:00. Attempt to book class B in Room 1 on Sunday at 08:00. Verify the app intercepts the exception and displays an Arabic warning toast. |
| Teacher Double-Booking | ADMN-06 | Business rule enforcement | Assign Teacher A to Room 1 at 08:00 Sunday. Attempt to assign Teacher A to Room 2 at 08:00 Sunday. Verify conflict warning appears. |
| Master Matrix Scrolling | ADMN-02 | Visual grid accessibility | Add multiple rooms (e.g. 5+). Verify the room columns scroll horizontally, while the time slot axis scrolls vertically. |
| Timeline vs Grid Toggle | ADMN-02 | View switching | Toggle between Timeline and Grid views. Verify both render correctly with data. |
| Dashboard Stat Count | ADMN-01 | Data calculation verification | Add a new student profile and mark them active. Check payouts stats, verify the active student counter increments immediately. |
| Daily/Monthly Revenue | ADMN-01 | Financial calculation | Record a payment. Verify daily revenue shows the amount. Change device date to next month, verify monthly revenue resets. |
| Yellow Highlighter Settlement | ADMN-08 | Transition animation and locking | Tap 'Settle' (تسوية) on a pending teacher payout. Confirm dialog. Verify the row gets amber border, gold badge, and locks against further edits. |
| Paid Payout Immutability | ADMN-08 | Security verification | Attempt to settle an already-paid payout. Verify the action is disabled or rejected. |
| Payout History Tab | ADMN-07 | Tab switching | Switch to History tab. Verify paid payouts appear with correct styling. |
| Pull-to-Refresh | ADMN-01 | UX gesture | Pull down on dashboard. Verify stats and payout lists refresh with latest data. |

---

## Validation Audit 2026-05-23

| Metric | Count |
|--------|-------|
| Gaps found | 0 (no test framework configured) |
| Resolved | 4 plans compile and pass static analysis |
| Escalated | 16 behaviors to manual-only verification |

### Notes

- **No unit/integration test framework detected** in the project (no jest/vitest/pytest config at project level, no `*.test.*` files outside `node_modules/`).
- All 4 screen files (`teachers.tsx`, `classes.tsx`, `timetable.tsx`, `payouts.tsx`) exist, are populated with production code, and pass `tsc --noEmit`.
- Key implementation features verified via code inspection:
  - `teachers.tsx`: Uses `create_new_user`, `update_existing_user`, `set_user_active_status` RPCs. Has segmented teachers/secretaries tabs, search, phone validation (`/^0[567]\d{8}$/`), edit modal.
  - `classes.tsx`: Has classes/subjects/rooms segmented tabs. Handles `23503` FK violations on delete with Arabic alerts. Validates teacher pay ≤ class price.
  - `timetable.tsx`: Day selector (Saturday–Thursday). Timeline and Grid views. Teacher collision check before booking. Room overlap handled with Arabic error toast.
  - `payouts.tsx`: Dashboard stats (active students, teachers, weekly attendance, daily/monthly revenue). Segmented pending/history tabs. Settlement updates `status='paid'`, `paid_at`, `paid_by=user.id`. Yellow Highlighter styling (amber-500 border, gold badge "مدفوع"). Locks paid records.

---

## Validation Sign-Off

- [x] All tasks have static verify or manual-only coverage
- [x] Sampling continuity: typecheck runs between all tasks
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 10s
- [ ] `nyquist_compliant: true` — **FALSE**: No automated behavioral tests exist. All behavior verification is manual.

**Approval:** validated 2026-05-23

**Recommendation for future phases:**
Consider adding a test framework (e.g., Jest + React Native Testing Library) to enable automated component and integration tests. This would elevate `nyquist_compliant` to `true` and reduce manual verification burden.
