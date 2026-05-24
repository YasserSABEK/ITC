# Phase 7: Polish, Testing & Distribution - Research

## 1. Expo Router SDK 52 Global Error Boundary

Expo Router v3 (SDK 52) provides a built-in `ErrorBoundary` interface that can be exported directly from any route. If a component crashes, Expo Router will catch the error and render this fallback.

### Custom Global Error Boundary
To implement an Arabized global crash screen with a custom look, we can export a custom `ErrorBoundary` component in `app/_layout.tsx`:

```tsx
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { CairoBold, Cairo } from '../src/components/Text'; // Custom components or style objects

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View className="flex-1 bg-slate-950 items-center justify-center p-6">
      <View className="bg-slate-900 border border-red-900/50 p-6 rounded-2xl w-full max-w-sm items-center shadow-xl">
        <Text className="text-red-500 font-cairoBold text-lg mb-2 text-center">
          عذراً، حدث خطأ غير متوقع
        </Text>
        <Text className="text-slate-400 font-cairo text-sm text-center mb-6 leading-5">
          {error.message || "واجه التطبيق مشكلة تقنية ولم يتمكن من الاستمرار."}
        </Text>
        
        <Pressable 
          onPress={retry}
          className="bg-orange-500 active:opacity-90 py-3 px-6 rounded-xl w-full"
        >
          <Text className="text-white font-cairoBold text-center text-sm">
            إعادة المحاولة
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
```

This prevents any JavaScript-level crashes from silently killing the app, allowing users to safely refresh the query cache and restart.

---

## 2. Network Status Listening with NetInfo

To show an offline warning banner when the device loses connection:
- Package: `@react-native-community/netinfo`
- Hook: `useNetInfo()` or subscribing manually inside a provider.

We can add a listener to `app/_layout.tsx` or wrap the app in an `OfflineBannerProvider`:

```tsx
import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

export function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState<boolean | null>(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected);
    });
    return unsubscribe;
  }, []);

  return isConnected;
}
```

---

## 3. Expo React Native Integration Testing

To write integration tests that verify database rules and subscription decrements:
- Package: `jest-expo` and `@testing-library/react-native`
- Since Expo SDK 52 uses standard Node-based Jest configurations, we can mock `supabase-js` to simulate our attendance log insert, delete, and payment updates.

### Mock Test Scenario (Attendance -> Subscription Decrement -> Payout Trigger)

```typescript
import { renderHook, act } from '@testing-library/react-hooks';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../src/lib/supabase';

// Mocking Supabase Client queries
jest.mock('../src/lib/supabase', () => ({
  supabase: {
    from: jest.fn().mockReturnThis(),
    insert: jest.fn(),
    delete: jest.fn(),
  }
}));

describe('Attendance & Payout Pipeline', () => {
  it('decrements session credit on attendance log insert', async () => {
    // Assert logic
  });
});
```

---

## 4. EAS Build Android Configuration (`eas.json`)

To compile signed APK files for Android testing, `eas.json` should have the `"buildType": "apk"` property configured inside the preview profile:

```json
{
  "cli": {
    "version": ">= 10.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {}
  },
  "submit": {
    "production": {}
  }
}
```

Running `eas build --platform android --profile preview --local` compiles a signed APK locally on the development machine, bypassing EAS cloud queues and generating an installable `.apk` file ready to share with testers.

---

## 5. Validation Architecture

### Dimension 8 Checklist
- [x] Skeletons are implemented for loading screens.
- [x] Localized empty states exist for lists.
- [x] NetInfo handler reacts to offline states.
- [x] Global router ErrorBoundary covers layout trees.
- [x] Integration tests prove subscription-attendance-payout transaction safety.
