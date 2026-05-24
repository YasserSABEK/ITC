# Phase 8: PWA Config & iOS Support - Context

**Gathered:** 2026-05-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Configure the `itc-web` Next.js application to be 100% PWA-ready for standalone iOS Safari installation, including a Web App Manifest, Service Worker caching static assets, a client-side Service Worker registration script in the root layout, and native iOS home-screen meta tags.

</domain>

<decisions>
## Implementation Decisions

### PWA Web App Manifest (PWA-01)
- Create `src/app/manifest.ts` using Next.js Metadata Route to dynamically serve a valid `/manifest.json`.
- Settings:
  - `display`: `"standalone"`
  - `background_color`: `"#020617"` (slate-950)
  - `theme_color`: `"#ea580c"` (orange-600)
  - `name`: `"ITC School Management"`
  - `short_name`: `"ITC"`
  - `start_url`: `"/"`
  - `orientation`: `"portrait"`
  - `icons`: A complete set of compliant icons under `/public/icons/` (e.g., 192x192, 512x512).

### Service Worker Caching (PWA-02)
- Build a service worker at `public/sw.js` that intercepts fetch requests and implements a Cache-First or Stale-While-Revalidate strategy for:
  - Next.js static chunks and CSS.
  - Fonts (Cairo, Inter).
  - PWA icons and local assets.
- Fallback gracefully when offline to served cached static assets.

### Service Worker Registration (PWA-03)
- Register `sw.js` client-side using `navigator.serviceWorker.register` in a custom `useEffect` within `src/app/layout.tsx` or a dedicated layout-wrapper client component.

### iOS App Shell Customization (PWA-04)
- Configure standard Apple viewport and meta tags within Next.js root layout metadata:
  - `apple-mobile-web-app-capable`: `yes`
  - `apple-mobile-web-app-status-bar-style`: `black-translucent`
  - Apple touch icon definitions link to standard iOS touch icons (e.g. `apple-touch-icon.png`).

### Claude's Discretion
- The exact cache versioning strategy in `sw.js`.
- The exact service worker activation and cache-cleaning logic.
- Exact loading indicator styles when checking PWA installable state.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Requirements
- `.planning/PROJECT.md` — Project context and business rules
- `.planning/REQUIREMENTS.md` — Traceable requirements (PWA-01, PWA-02, PWA-03, PWA-04)
- `.planning/ROADMAP.md` — Milestone definitions

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/app/layout.tsx` — Main Next.js root layout to append Service Worker registration and Apple metadata.
- `/public` — Root public folder to host static icons, manifest metadata assets, and the service worker file `sw.js`.

### Established Patterns
- Next.js 16 (App Router) standard metadata configuration.
- Next.js `manifest.ts` route support.
- Tailwind CSS v4 styling structure in `globals.css`.

### Integration Points
- `src/app/layout.tsx` (Service Worker registration and viewport/metadata configuration).
- `public/sw.js` (service worker implementation).
- `src/app/manifest.ts` (JSON manifest generator).

</code_context>

<specifics>
## Specific Ideas

- Ensure `sw.js` is served from the root of `/public` so it operates in the root scope `/` for the application domain.
- Ensure that dynamic routing paths are handled gracefully in the offline caching strategy.

</specifics>

<deferred>
## Deferred Ideas

- Offline database sync — Deferred to Phase 13 / Future Milestone.
- Push Notifications — Out of scope for this PWA configuration phase.

</deferred>

---

*Phase: 08-pwa-config-ios-support*
*Context gathered: 2026-05-24*
