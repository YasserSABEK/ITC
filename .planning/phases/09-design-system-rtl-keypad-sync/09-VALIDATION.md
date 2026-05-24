---
phase: 9
slug: design-system-rtl-keypad-sync
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-05-24
---

# Phase 9 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest + React Testing Library |
| **Config file** | `itc-web/vitest.config.ts` |
| **Quick run command** | `npm run test` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run components/` or check build
- **After every plan wave:** Run Next.js local build check: `npm run build`
- **Before `/gsd-verify-work`:** Full suite must be green and build passes
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 09-01-01 | 01 | 1 | DSYN-01 | static | `grep -q "slate-950" src/app/globals.css` | ✅ W1 | ⬜ pending |
| 09-01-02 | 01 | 1 | DSYN-02 | static | `grep -q "dir=\"rtl\"" src/app/layout.tsx` | ✅ W1 | ⬜ pending |
| 09-01-03 | 01 | 2 | DSYN-03 | unit | `npx vitest run src/components/ui/GlassCard.test.tsx` | ❌ W0 | ⬜ pending |
| 09-01-04 | 01 | 2 | DSYN-03 | unit | `npx vitest run src/components/ui/StatusBadge.test.tsx` | ❌ W0 | ⬜ pending |
| 09-01-05 | 01 | 2 | DSYN-03 | unit | `npx vitest run src/components/ui/ProgressRing.test.tsx` | ❌ W0 | ⬜ pending |
| 09-01-06 | 01 | 2 | DSYN-03 | unit | `npx vitest run src/components/ui/LoadingSkeleton.test.tsx` | ❌ W0 | ⬜ pending |
| 09-02-01 | 02 | 3 | DSYN-04 | unit | `npx vitest run src/components/auth/PinKeypad.test.tsx` | ❌ W0 | ⬜ pending |
| 09-02-02 | 02 | 3 | DSYN-04 | unit | `npx vitest run src/lib/auth-utils.test.ts` | ❌ W0 | ⬜ pending |
| 09-02-03 | 02 | 3 | DSYN-04 | static | `grep -q "PinKeypad" src/app/login/page.tsx` | ✅ W3 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `itc-web/vitest.config.ts` — configuration file for running tests
- [ ] `itc-web/src/lib/auth-utils.test.ts` — stubs for testing auth mapping functions
- [ ] `itc-web/src/components/ui/GlassCard.test.tsx` — test cases for Card rendering and backdrop filters
- [ ] `itc-web/src/components/ui/StatusBadge.test.tsx` — unit tests verifying colors for success, warning, danger states

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Hover & Active scale feedback | DSYN-04 | Screen-specific CSS transitions can only be visually verified | Open `/login` in local browser, click/hover keypad buttons, verify buttons compress dynamically (`active:scale-95`). |
| Standalone scrolling | DSYN-01 | Touch scrolling behaviors require visual confirmation | Access app from mobile simulator, scroll, verify scrollbar is dark and background stays solid `#020617`. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
