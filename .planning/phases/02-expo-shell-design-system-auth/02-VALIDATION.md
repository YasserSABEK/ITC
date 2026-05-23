---
phase: 02
slug: expo-shell-design-system-auth
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-05-23
---

# Phase 02 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Expo CLI Lint & Typecheck |
| **Config file** | `itc-mobile/tsconfig.json` |
| **Quick run command** | `cd itc-mobile && npx tsc --noEmit` |
| **Full suite command** | `cd itc-mobile && npx tsc --noEmit && npm run lint` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd itc-mobile && npx tsc --noEmit`
- **After every plan wave:** Run typecheck and lint checks
- **Before `/gsd-verify-work`:** Full suite must pass compilation without warnings
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | COMP-01 | structure | `test -f itc-mobile/app/_layout.tsx` | ❌ W0 | ⬜ pending |
| 02-01-02 | 01 | 1 | COMP-02 | structure | `test -d itc-mobile/app/(admin) && test -d itc-mobile/app/(secretary)` | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 2 | COMP-03 | structure | `test -f itc-mobile/src/components/GlassCard.tsx` | ❌ W0 | ⬜ pending |
| 02-03-01 | 03 | 3 | AUTH-01 | static | `cd itc-mobile && npx tsc --noEmit` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `itc-mobile/tsconfig.json` — type checker rules
- [ ] `itc-mobile/package.json` — ESLint setup for code style

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| RTL Alignment | COMP-01 | Visual styling layout verification | Run the app on the simulator and confirm text alignment starts from the right. |
| Custom Font Cairo | COMP-01 | Custom typography rendering check | Verify title typography uses the rounded geometric strokes of Cairo font. |
| PIN Authentication | AUTH-01 | Multi-step interactive flow | Type '0555555555' and PIN '123456' on custom keypad. Confirm transition to Admin class screen. |
| Auto-Login Redirect | AUTH-03 | Native app startup state verification | Terminate the active simulator session. Relaunch it. Confirm the landing screen automatically bypasses login and targets classes. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
