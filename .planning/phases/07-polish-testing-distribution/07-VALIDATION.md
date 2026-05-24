---
phase: 07
slug: polish-testing-distribution
status: planning
nyquist_compliant: false
wave_0_complete: true
created: 2026-05-24
---

# Phase 07 — Validation Strategy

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
| 07-01-01 | 01 | 1 | POLISH-01 | static | `test -f itc-mobile/app/_layout.tsx && cd itc-mobile && npx tsc --noEmit` | ⬜ no | ⬜ pending |
| 07-01-02 | 01 | 1 | POLISH-02 | static | `test -f itc-mobile/src/hooks/useNetworkStatus.ts && cd itc-mobile && npx tsc --noEmit` | ⬜ no | ⬜ pending |
| 07-02-01 | 02 | 2 | EAS-01 | static | `test -f itc-mobile/eas.json` | ⬜ no | ⬜ pending |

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
| Loading Skeletons | POLISH-01 | Visual rendering validation | Trigger a slow network status in simulator. Go to payouts list, and confirm loading skeleton shimmer animation displays before real data loads. |
| Global Error Fallback | POLISH-01 | Runtime exception recovery | Temporarily throw a JavaScript error inside a screen (e.g. `throw new Error('Test Crash')`). Verify custom Arabized Error Boundary page displays with a reload action. |
| Offline Network Banner | POLISH-02 | Connection change listener | Toggle cellular or Wi-Fi offline on the mobile device. Verify the orange Arabized network warning banner slides down from the top, and disappears once online status returns. |
| EAS APK Generation | EAS-01 | APK build verification | Run EAS local compilation tool. Verify it produces a signed, installable Android APK file on the machine. |

---

## Validation Sign-Off

- [ ] All tasks have static verify or manual-only coverage
- [ ] Sampling continuity: typecheck runs between all tasks
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` — **FALSE**: All behavior verification is manual or static compile-safe checking.

**Approval:** pending 2026-05-24
