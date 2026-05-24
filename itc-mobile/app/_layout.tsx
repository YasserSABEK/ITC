import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Cairo_400Regular, Cairo_700Bold } from '@expo-google-fonts/cairo';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Updates from 'expo-updates';
import { I18nManager, Platform } from 'react-native';
import { useAuthSession } from '../src/hooks/useAuthSession';
import { QueryClientProvider, QueryErrorResetBoundary } from '@tanstack/react-query';
import { queryClient } from '../src/lib/queryClient';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { OfflineBanner } from '../src/components/OfflineBanner';
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';
import '../global.css';

// Suppress Reanimated strict-mode warnings caused by NativeWind v4 CSS interop
configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
});

// Force RTL layout at runtime
try {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
  // Only reload on production native builds to avoid infinite bundling/reload loops in Expo Go or Web
  if (!I18nManager.isRTL && Platform.OS !== 'web' && !__DEV__) {
    Updates.reloadAsync();
  }
} catch (e) {
  console.warn('Failed to force RTL layout at runtime:', e);
}

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  const { sessionState } = useAuthSession();

  // The application is ready only when fonts are resolved AND auth state checking completes
  const isReady = (fontsLoaded || fontError) && sessionState !== 'checking';

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryErrorResetBoundary>
          {({ reset }) => (
            <ErrorBoundary onReset={reset}>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="index" />
                <Stack.Screen name="login" />
                <Stack.Screen name="(superadmin)" />
                <Stack.Screen name="(secretary)" />
                <Stack.Screen name="(teacher)" />
                <Stack.Screen name="(student)" />
                <Stack.Screen name="styleguide" />
              </Stack>
            </ErrorBoundary>
          )}
        </QueryErrorResetBoundary>
        <OfflineBanner />
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}


