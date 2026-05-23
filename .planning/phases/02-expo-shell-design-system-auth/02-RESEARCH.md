# Phase 2 Technical Research: Expo Shell, Design System & Auth

**Date:** 2026-05-23
**Status:** Completed

---

## 1. Expo SDK 52 + NativeWind v4 Scaffolding

### Expo CLI Bootstrapping
Expo SDK 52 utilizes Expo Router v3. We can scaffold a clean TypeScript-enabled project using:
```bash
npx create-expo-app@latest itc-mobile --template blank-typescript --no-install
```

### NativeWind v4 Configuration
NativeWind v4 is a complete rewrite using Tailwind v4. The setup requires installing `tailwindcss`, `nativewind` and configuring `metro.config.js` and `global.css`.

1. **Install Dependencies**:
```bash
npm install nativewind@latest tailwindcss@latest react-native-reanimated react-native-safe-area-context react-native-screens expo-router expo-constants expo-linking
```

2. **Tailwind Styling Entrypoint**:
Create `global.css` in the project root:
```css
@import "tailwindcss";
```

3. **Metro Configuration (`metro.config.js`)**:
Modify Metro config to enable CSS support:
```javascript
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
```

4. **Babel Configuration (`babel.config.js`)**:
NativeWind v4 requires the Babel plugin:
```javascript
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
  };
};
```

---

## 2. Right-to-Left (RTL) & Arabic Layout in React Native

Algerian school workflow mandates RTL layouts when Arabic language is selected (default).

1. **Force RTL in App Entry**:
Inside `app/_layout.tsx`:
```typescript
import { I18nManager } from "react-native";
import * as Updates from "expo-updates";

// Force RTL layout
if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
  // Reload app to apply layout changes
  Updates.reloadAsync();
}
```

2. **RTL Flexbox Constraints**:
- Avoid hardcoded `left` or `right` values. Use semantic spatial properties:
  - `start` instead of `left`
  - `end` instead of `right`
  - `paddingStart`, `paddingEnd`, `marginStart`, `marginEnd`
- In Tailwind/NativeWind, use logical utilities:
  - `ps-4` (padding-start), `pe-2` (padding-end)
  - `ms-4` (margin-start), `me-2` (margin-end)
  - `text-start`, `text-end`

---

## 3. Cairo Font Loading & Splash Screen Control

To avoid font flashes, we keep the splash screen visible until custom fonts are loaded.

```typescript
import { useFonts, Cairo_400Regular, Cairo_500Medium, Cairo_700Bold } from "@expo-google-fonts/cairo";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null; // Keep showing native splash screen
  }

  return <Slot />;
}
```

---

## 4. Supabase Client & SecureStore Session Persistence

React Native requires a custom storage adapter for Supabase to persist credentials in a secure sandbox. We use `expo-secure-store`.

### SecureStore Storage Adapter (`src/lib/supabaseStorage.ts`)
```typescript
import * as SecureStore from "expo-secure-store";

export const ExpoSecureStoreAdapter = {
  getItem: (key: string) => {
    return SecureStore.getItemAsync(key);
  },
  setItem: (key: string, value: string) => {
    return SecureStore.setItemAsync(key, value);
  },
  removeItem: (key: string) => {
    return SecureStore.deleteItemAsync(key);
  },
};
```

### Initialize Supabase Client (`src/lib/supabase.ts`)
```typescript
import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-layer"; // or standard @supabase/supabase-js
import { ExpoSecureStoreAdapter } from "./supabaseStorage";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
```

---

## 5. Session Routing & Role Extraction

On load, we unpack the JWT to extract `app_metadata.role` and route to the correct layout subfolder.

```typescript
import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import { useRouter } from "expo-router";
import { Session } from "@supabase/supabase-js";
import { jwtDecode } from "jwt-decode";

interface CustomJWT {
  app_metadata: {
    role?: "superadmin" | "secretary" | "teacher" | "student";
  };
}

export function useAuthSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // 1. Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
      handleRedirect(session);
    });

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      handleRedirect(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleRedirect = (session: Session | null) => {
    if (!session) {
      router.replace("/login");
      return;
    }

    try {
      const decoded = jwtDecode<CustomJWT>(session.access_token);
      const role = decoded.app_metadata.role;
      
      switch (role) {
        case "superadmin":
          router.replace("/(admin)/classes");
          break;
        case "secretary":
          router.replace("/(secretary)/students");
          break;
        case "teacher":
          router.replace("/(teacher)/classes");
          break;
        case "student":
          router.replace("/(student)/timetable");
          break;
        default:
          router.replace("/login");
      }
    } catch (e) {
      router.replace("/login");
    }
  };

  return { session, loading };
}
```

---

## 6. PIN Keypad & Login Screen Visual Specs

The PIN login page features a keypad composed of custom action grids:

- **Keypad Design**: Grid layout of buttons (1-9, Clear/Delete on bottom-left, 0, Submit/Go on bottom-right).
- **Security Check**: Keypad disables inputs after 6 digits are loaded.
- **Login Action**:
```typescript
const handlePinSubmit = async (phone: string, pin: string) => {
  const email = `${phone}@itc.local`;
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: pin,
  });
  if (error) {
    throw new Error(error.message);
  }
};
```

## 7. Validation Architecture

To verify this phase is successful, the following tests will be performed:
1. **Compilation Validation:** Ensure `npx expo start` starts Metro server without errors.
2. **Session Security Lock:** Sign in and close the app. Relaunch it to verify auto-login routes the user directly to their respective portal dashboard.
3. **Logout Cleanup:** Click logout and verify the `SecureStore` token key is fully deleted, forcing the app back to the `/login` PIN keyboard.
