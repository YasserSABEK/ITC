---
phase: 13
slug: real-time-sync-verification
status: completed
nyquist_compliant: true
wave_0_complete: true
created: 2026-05-24
---

# Phase 13 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest / testing-library / supabase-js / ws |
| **Config file** | `itc-web/package.json` |
| **Quick run command** | `npm --prefix itc-web run test` |
| **Full suite command** | `npm --prefix itc-web run test` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm --prefix itc-web run test`
- **After every plan wave:** Run `npm --prefix itc-web run test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 13-01-01 | 01 | 1 | RTSY-01 | integration | `npm --prefix itc-web run test` | ✅ Yes | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `itc-web/src/__tests__/realtime-fire-drill.test.ts` — integration test verifying supabase realtime subscription events and client-side invalidations.

---

## Manual-Only Verifications Verified

| Behavior | Requirement | Status | Test Instructions / Evidence |
|----------|-------------|:---:|-------------------|
| Client disconnect and reconnect recovery | RTSY-01 | ✅ Green | Toggle Wi-Fi or turn on Airplane mode during an active session, observe status indicator transitioning from Connected to Disconnected and back to Connected, ensuring queries automatically refetch. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved & verified 2026-05-24
