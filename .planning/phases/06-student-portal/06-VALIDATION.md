---
phase: 06
slug: student-portal
status: planning
nyquist_compliant: false
wave_0_complete: true
created: 2026-05-24
---

# Phase 06 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> No automated unit test framework configured — validation relies on static type checking and manual UI verification.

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
| 06-01-01 | 01 | 1 | STUD-01 | static | `test -f itc-mobile/app/(student)/timetable.tsx && cd itc-mobile && npx tsc --noEmit` | ⬜ no | ⬜ pending |
| 06-01-02 | 01 | 1 | STUD-02, STUD-03 | static | `test -f itc-mobile/app/(student)/subscriptions.tsx && cd itc-mobile && npx tsc --noEmit` | ⬜ no | ⬜ pending |
| 06-01-03 | 01 | 1 | STUD-04 | static | `test -f itc-mobile/app/(student)/subscriptions.tsx && cd itc-mobile && npx tsc --noEmit` | ⬜ no | ⬜ pending |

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
| Timetable Layout | STUD-01 | Layout alignment & rendering | Log in as a student (e.g. 0550112233). Go to the Timetable tab. Verify the weekly schedule displays by day, and RTL Arabic names align properly. |
| Progress Ring Percentage | STUD-02 | Visual display logic | As a student, view the active subscription Progress Ring. If 3 out of 8 sessions have been marked completed, the ring should display 37% (or 3/8) with the correct visual arc. |
| Warning Banner Alert | STUD-03 | Visual threshold trigger | Log in as a student whose subscription has 1 session remaining. Go to "My Subscriptions". Verify a red/orange Arabic banner is visible warning that only 1 session remains. |
| Payments Ledger | STUD-04 | Scrollable list layout | As a student, view payment history ledger. Verify past cash receipts are displayed with correct DZD formatting and receipt numbers. |

---

## Validation Sign-Off

- [ ] All tasks have static verify or manual-only coverage
- [ ] Sampling continuity: typecheck runs between all tasks
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` — **FALSE**: No automated behavioral tests exist. All behavior verification is manual.

**Approval:** pending 2026-05-24
