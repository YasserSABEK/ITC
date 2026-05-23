---
phase: 03
slug: admin-portal-crud
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-05-23
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Expo CLI Lint & Typecheck |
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
| 03-01-01 | 01 | 1 | ADMN-03 | static | `test -f itc-mobile/app/(superadmin)/teachers.tsx` | ✅ Yes | ⬜ pending |
| 03-02-01 | 02 | 1 | ADMN-04, ADMN-05 | static | `test -f itc-mobile/app/(superadmin)/classes.tsx` | ✅ Yes | ⬜ pending |
| 03-03-01 | 03 | 2 | ADMN-02, ADMN-06 | static | `test -f itc-mobile/app/(superadmin)/timetable.tsx` | ✅ Yes | ⬜ pending |
| 03-04-01 | 04 | 2 | ADMN-01, ADMN-07, ADMN-08 | static | `test -f itc-mobile/app/(superadmin)/payouts.tsx` | ✅ Yes | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `itc-mobile/tsconfig.json` — type checker rules
- [x] `itc-mobile/package.json` — dependencies configured

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Phone Normalization | ADMN-03 | String parsing & formatting | Create a teacher. Enter "+213555123456" or "555123456". Verify the DB shows "0555123456" in the local format. |
| Inactive Account Style | ADMN-03 | Visual styling distinction | Toggle active status of a secretary. Verify their list card becomes opaque/greyed out with an "Inactive" status badge. |
| Overlapping Slot Block | ADMN-06 | DB unique constraint handling | Book class A in Room 1 on Sunday at 08:00. Attempt to book class B in Room 1 on Sunday at 08:00. Verify the app intercepts the exception and displays an Arabic warning toast/banner. |
| Master Matrix Scrolling | ADMN-02 | Visual grid accessibility | Add multiple rooms (e.g. 5+). Verify the room columns scroll horizontally, while the time slot axis scrolls vertically. |
| Yellow Highlighter Settlement | ADMN-08 | Transition animation and locking | Tap 'Settle' (تسوية) on a pending teacher payout. Settle it. Verify the row animates a glowing yellow border, shows a gold badge, and locks inputs. |
| Dashboard Stat Count | ADMN-01 | Data calculation verification | Add a new student profile and mark them active. Check payouts stats, verify the active student counter increments immediately. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
