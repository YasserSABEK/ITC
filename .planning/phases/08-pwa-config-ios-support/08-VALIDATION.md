---
phase: 8
slug: pwa-config-ios-support
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-05-24
---

# Phase 8 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None (Manual & build verification) |
| **Config file** | None |
| **Quick run command** | `npm run lint` |
| **Full suite command** | `npm run build` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run lint`
- **After every plan wave:** Run `npm run build`
- **Before `/gsd-verify-work`:** Build must be successful
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 08-01-01 | 01 | 1 | PWA-01 | build | `npm run build` | ❌ W0 | ⬜ pending |
| 08-01-02 | 01 | 1 | PWA-02 | check | `test -f public/sw.js` | ❌ W0 | ⬜ pending |
| 08-01-03 | 01 | 1 | PWA-03 | check | `grep -q "sw.js" src/app/layout.tsx || grep -q "sw.js" src/components/PwaRegister.tsx` | ❌ W0 | ⬜ pending |
| 08-01-04 | 01 | 1 | PWA-04 | check | `grep -q "apple-mobile-web-app-capable" src/app/layout.tsx` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing Next.js build infrastructure covers all phase requirements.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Manifest Endpoint | PWA-01 | Needs browser/server runtime | Run dev server (`npm run dev`), load `http://localhost:3000/manifest.json` and verify valid JSON structure is returned. |
| Service Worker Registration | PWA-03 | Requires browser execution context | Open the browser's DevTools Application tab under Service Workers and check that `sw.js` is registered, active, and running. |
| Standalone iOS Viewport | PWA-04 | iOS specific behavior | In Chrome DevTools Device Mode (select iPhone 12/13/14), check that viewport tags rendering scales to standalone fullscreen mode. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending 2026-05-24
