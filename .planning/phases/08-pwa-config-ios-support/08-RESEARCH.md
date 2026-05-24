# Phase 8 Research: PWA Config & iOS Support

**Completed:** 2026-05-24
**Status:** Complete

---

## Standard Stack

- **Next.js 16.1+** (App Router metadata api & dynamic route `manifest.ts`)
- **Service Worker API** (Native navigator.serviceWorker API supported in all modern browsers, including iOS Safari 11.3+)
- **Web App Manifest Specification** (W3C standard for installing web apps)
- **Workbox / Native Service Worker** (Standard, robust caching mechanisms)

---

## Architecture Patterns

### 1. Web App Manifest via Next.js Route (`manifest.ts`)
Instead of hardcoding a static `/public/manifest.json`, Next.js App Router provides a dynamic `manifest.ts` file generator under `src/app/manifest.ts`. This dynamically creates a compliant manifest endpoint that Next.js auto-registers in `<head>`.
- **Dynamic configuration:** Allows for dynamically setting theme colors or localizing based on language preferences.
- **RTL and Language support:** Defines the language of the application (Arabic) and the RTL text direction.

### 2. Service Worker Scope & Serving (`public/sw.js`)
Service workers only control requests from the path they are located in and downwards.
- **Serving location:** To control the entire application, `sw.js` MUST be placed in the `/public` directory to be served at the root URL `/sw.js`.
- **Active Lifecycle:** Must install, activate, clean up old caches immediately, and use a cache-first or stale-while-revalidate strategy.

### 3. iOS Standalone PWA Optimization ("Add to Home Screen")
Safari on iOS has specific requirements for web apps to run in standalone, app-like mode without showing the browser address bar or bottom navigation buttons.
- **App Shell Mode:** Requires `apple-mobile-web-app-capable` meta tags.
- **Status Bar Color:** Set to `black-translucent` or `default` to customize notch area blending.
- **Touch Icons:** Specify an `apple-touch-icon.png` link in the head to populate the iOS Home Screen icon correctly.

---

## Don't Hand-Roll

- **Don't Hand-Roll Icon Scaling manually:** Use high-quality multi-size icon assets (192x192, 512x512) and Apple touch-icons.
- **Don't Hand-Roll Service Worker build toolchains** unless necessary: Standard vanilla Javascript Service Worker is robust, lightweight, has zero external dependencies, and is easy to debug without complex Webpack/Next.js config injections.

---

## Common Pitfalls

- **Service Worker Caching Next.js Hot Reloads (in Development):** In a dev environment, service workers caching static assets will interfere with React updates. The registration script MUST disable the service worker registration when running in development (`process.env.NODE_ENV === 'development'`).
- **iOS Notch & safe-area-inset-top:** When running as a standalone PWA on iOS, the system status bar floats on top of the web viewport. If not padded, header content overlaps with the clock/battery. Solution: Set the background of the app to `slate-950` matching the header and use `viewport-fit=cover` in the viewport meta tag with `padding-top: env(safe-area-inset-top)`.
- **Caching API / Auth Requests:** Never let the service worker cache `/api/auth/` or Supabase REST queries! The fetch event handler must explicitly ignore external API endpoints or database requests to avoid stale auth states.

---

## Code Examples

### 1. Dynamic Web App Manifest (`src/app/manifest.ts`)
```typescript
import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ITC School Management',
    short_name: 'ITC',
    description: 'ITC School Management Web Sync & PWA',
    start_url: '/',
    display: 'standalone',
    background_color: '#020617', // slate-950
    theme_color: '#ea580c', // orange-600
    orientation: 'portrait',
    dir: 'rtl',
    lang: 'ar',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
```

### 2. Service Worker (`public/sw.js`)
```javascript
const CACHE_NAME = 'itc-cache-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/apple-touch-icon.png',
  '/favicon.ico',
];

// Install Event - cache core shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event - clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - cache-first with network fallback for assets, bypass for APIs
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Bypass Supabase database and authentication APIs
  if (url.origin.includes('supabase.co') || url.pathname.includes('/api/')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).then((response) => {
        // Cache valid static responses
        if (
          response &&
          response.status === 200 &&
          response.type === 'basic' &&
          (url.pathname.startsWith('/_next/') || url.pathname.endsWith('.woff2') || url.pathname.endsWith('.png'))
        ) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      });
    })
  );
});
```

### 3. Client Registration Hook (`src/components/PwaRegister.tsx`)
```typescript
'use client';

import { useEffect } from 'react';

export default function PwaRegister() {
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      process.env.NODE_ENV === 'production'
    ) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((registration) => {
            console.log('PWA Service Worker registered successfully:', registration.scope);
          })
          .catch((error) => {
            console.error('PWA Service Worker registration failed:', error);
          });
      });
    }
  }, []);

  return null;
}
```

---
*Phase: 08-pwa-config-ios-support*
*Research completed: 2026-05-24*
