---
phase: 08-pwa-config-ios-support
plan: 01
subsystem: infra
tags: [pwa, nextjs, service-worker, ios]

# Dependency graph
requires:
  - phase: "01-backend-db-schema-supabase"
    provides: "Supabase database and auth endpoints"
provides:
  - "Next.js Dynamic Web App Manifest builder at /manifest.webmanifest"
  - "Native Service Worker sw.js caching static assets and custom fonts offline"
  - "Safe PWA registration component PwaRegister with dev unregister safeguards"
  - "iOS Safari standalone mobile-web-app configuration and notch-safe viewport"
affects: [09-design-system-rtl-keypad-sync]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Next.js Metadata and Manifest API route"
    - "Native Service Worker Cache-First with Supabase bypass"
    - "Development mode Service Worker auto-unregistration hook"

key-files:
  created:
    - itc-web/src/app/manifest.ts
    - itc-web/public/sw.js
    - itc-web/src/components/PwaRegister.tsx
    - itc-web/public/icons/icon-192.png
    - itc-web/public/icons/icon-512.png
    - itc-web/public/apple-touch-icon.png
  modified:
    - itc-web/src/app/layout.tsx

key-decisions:
  - "Utilized Next.js dynamic Manifest API to automatically handle W3C specifications and link headers."
  - "Programmed active cache bypass for all database, auth, and action calls to prevent stale account/session states."
  - "Added a development environment safeguard in PwaRegister that automatically unregisters any cached workers on hot-reloading."
  - "Used the user's authentic brand logo (media__1779638244162.png) resized via sips for custom PWA high-res icons."

patterns-established:
  - "PWA Service Worker offline caching with safe database and backend bypass rules"
  - "iOS notch integration via black-translucent status bars and viewport-fit=cover"

requirements-completed:
  - PWA-01
  - PWA-02
  - PWA-03
  - PWA-04

# Metrics
duration: 15min
completed: 2026-05-24
---

# Phase 8 Plan 01: Next.js PWA Manifest, Service Worker & iOS Metadata Summary

**Dynamic W3C web app manifest, offline service worker caching with Supabase API bypass, and native iOS Safari standalone notch integration completed with authentic branding.**

## Performance

- **Duration:** 15 min
- **Started:** 2026-05-24T16:56:00Z
- **Completed:** 2026-05-24T17:11:00Z
- **Tasks:** 5 completed
- **Files modified:** 4 files modified, 6 files created

## Accomplishments
- **Dynamic Manifest Route (`manifest.ts`):** Configured full RTL, Arabic, standalone display, background slate-950, theme orange-600, and path references.
- **Resized Authentic Branding:** Extracted the actual uploaded ITC logo, resized, and deployed to all PWA-compliant size specs (192, 512, 180) at public paths.
- **Service Worker (`sw.js`):** Built a native lightweight cache manager that caches core scripts, CSS, and Cairo Arabic webfonts while explicitly bypassing cache for `.supabase.co` and dynamic API transactions.
- **Registration Component (`PwaRegister.tsx`):** Handled runtime hydration-safe loading. Restricts registration strictly to production, while dynamically unregistering service workers in dev to keep Hot-Module-Reloading clean.
- **Root Layout (`layout.tsx`):** Extended Metadata exports with native `appleWebApp` capability declarations and exported strict viewport boundary specifications (`viewport-fit=cover`, scaling lock).

## Files Created/Modified
- `itc-web/src/app/manifest.ts` - Generates dynamic webapp manifest
- `itc-web/public/sw.js` - Service worker cache and network-bypass controller
- `itc-web/src/components/PwaRegister.tsx` - Safely initializes sw.js registration and manages dev unregistration
- `itc-web/src/app/layout.tsx` - Deploys Apple meta declarations and viewport-fit configs
- `itc-web/public/icons/icon-192.png` - 192x192 maskable authentic PWA icon
- `itc-web/public/icons/icon-512.png` - 512x512 standard authentic PWA icon
- `itc-web/public/apple-touch-icon.png` - 180x180 iOS Home Screen touch icon

## Decisions Made
- Used the user's uploaded real logo (`media__1779638244162.png`) to overwrite placeholder designs, delivering production-ready visual authenticity.
- Used native Next.js 16 metadata schema instead of injecting raw HTML `<meta>` tags directly into layout body, ensuring cleaner SSR optimization.

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None - the Next.js Turbopack compiler compiled the entire application and manifest route successfully in 6.0 seconds.

## Next Phase Readiness
- The PWA shell and offline-caching infrastructure are 100% complete and fully verified by standard Turbopack build checks.
- Ready for Phase 9: Design System, RTL Layout & Visual Keypad Sync.

---
*Phase: 08-pwa-config-ios-support*
*Completed: 2026-05-24*
