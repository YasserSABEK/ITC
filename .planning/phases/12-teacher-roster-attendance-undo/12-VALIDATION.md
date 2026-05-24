---
phase: 12
slug: teacher-roster-attendance-undo
status: pending
nyquist_compliant: true
wave_0_complete: false
created: 2026-05-24
---

# Phase 12 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Next.js TypeScript Compiling & ESLint |
| **Config file** | `itc-web/tsconfig.json` |
| **Quick run command** | `cd itc-web && npx next lint` |
| **Full suite command** | `cd itc-web && npm run build` |
| **Estimated runtime** | ~15–30 seconds |

---

## Sampling Rate

- **After every task commit:** Run type checking and linter validations.
- **After every plan wave:** Verify page routing and ensure build success.
- **Before `/gsd-verify-work`:** Full Next.js production build (`npm run build`) must complete without any ESLint warnings or TypeScript errors.
- **Max feedback latency:** 30 seconds.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 12-01-01 | 01 | 1 | TEAW-01 | structure | `test -f itc-web/src/app/teacher/timetable/page.tsx` | ✅ Yes | ⬜ pending |
| 12-01-02 | 01 | 1 | TEAW-01 | static | `grep -q "/teacher/timetable" itc-web/src/app/teacher/layout.tsx` | ✅ Yes | ⬜ pending |
| 12-01-03 | 01 | 1 | TEAW-01 | static | `grep -q "auth.getUser" itc-web/src/app/teacher/page.tsx` | ✅ Yes | ⬜ pending |
| 12-01-04 | 01 | 2 | TEAW-02 | static | `grep -q "sessions_remaining" itc-web/src/app/teacher/page.tsx` | ✅ Yes | ⬜ pending |
| 12-02-01 | 02 | 3 | TEAW-03 | static | `grep -q "attendance_logs" itc-web/src/app/teacher/page.tsx` | ✅ Yes | ⬜ pending |
| 12-02-02 | 02 | 3 | TEAW-04 | structure | `grep -q "تراجع" itc-web/src/app/teacher/page.tsx` | ✅ Yes | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `itc-web/tsconfig.json` — strict type check requirements.
- [ ] `itc-web/package.json` — verified scripts and next-auth configuration.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Timetable Layout Grid | TEAW-01 | Layout rendering | Open `/teacher/timetable` and ensure classes are grouped under tabs from Saturday to Friday in correct RTL columns. |
| Session Status Badges | TEAW-02 | Visual badging | Select a class, verify student balances show color codes: Green (>1), Yellow (1), Red (0), Grey (Null). |
| Attendance Logging Action | TEAW-03 | State updates | Click present/absent button on a student card. Check that card visual borders turn green/red and remaining count decrements. |
| 5s Undo Toast | TEAW-04 | Timing animation | Log an attendance. Verify a floating Undo bar pops at the bottom of the page showing an animated countdown bar. Tapping "تراجع" within 5s restores counts. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verification or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verification
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

---

*Phase: 12-teacher-roster-attendance-undo*
*Validation plan completed: 2026-05-24*
