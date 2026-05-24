---
phase: 10
slug: admin-web-workspace-payouts
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-05-24
---

# Phase 10 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Next.js Build & Lint |
| **Config file** | tsconfig.json / eslint.config.mjs |
| **Quick run command** | `npm run lint` |
| **Full suite command** | `npm run build` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run lint`
- **After every plan wave:** Run `npm run build`
- **Before `/gsd-verify-work`:** Build must be green
- **Max feedback latency:** 20 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 10-01-01 | 01 | 1 | ADMW-01 | build | `npm run build` | ✅ | ⬜ pending |
| 10-02-01 | 02 | 1 | ADMW-02 | build | `npm run build` | ✅ | ⬜ pending |
| 10-03-01 | 02 | 2 | ADMW-03 | build | `npm run build` | ✅ | ⬜ pending |
| 10-04-01 | 03 | 2 | ADMW-04 | build | `npm run build` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing Next.js compilation, Lint checks, and TypeScript checking cover all phase requirements.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Create teacher bypassing auto-login | ADMW-01 | Auth Session Check | Log in as admin, create a new teacher, verify the admin session remains active and the teacher is successfully added to the database. |
| Add new Class and Timetable schedule | ADMW-02 | UI visual layout and relation sync | Create a new class with name, teacher, subject, room, day, start and end times, verify the new class and slots are visible. |
| Timetable weekly grid matrix | ADMW-03 | Room/Time Matrix layout | Navigate to `/admin/timetable`, verify rooms are columns/rows and time slots render accurately with Arabic Cairo fonts. |
| Payout settlement toggle | ADMW-04 | Settle state change | Go to `/admin/teacher-payouts`, select a pending payout, toggle settlement, verify status shifts to "paid" and highlights as settled. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 20s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-05-24
