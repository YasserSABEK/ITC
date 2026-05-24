import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';
import { WifiOff } from 'lucide-react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function OfflineBanner() {
  const netInfo = useNetInfo();
  const insets = useSafeAreaInsets();
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    // Only show banner if explicitly offline and not just starting up (isInternetReachable !== null)
    const isOffline = netInfo.isConnected === false && netInfo.isInternetReachable !== null;
    
    if (isOffline) {
      const timer = setTimeout(() => {
        setShowBanner(true);
      }, 2000);
      return () => clearTimeout(timer);
    } else {
      setShowBanner(false);
    }
  }, [netInfo.isConnected, netInfo.isInternetReachable]);

  if (!showBanner) return null;

  return (
    <Animated.View
      entering={SlideInDown}
      exiting={SlideOutDown}
      style={{ bottom: insets.bottom + 12 }}
      className="absolute left-4 right-4 bg-rose-600 rounded-xl px-4 py-3 shadow-xl flex-row items-center justify-end border border-rose-500/30 z-50"
    >
      <View className="flex-row items-center gap-3">
        <Text className="text-white font-cairo text-sm text-right">
          لا يوجد اتصال بالإنترنت. يعمل التطبيق في وضع القراءة فقط.
        </Text>
        <WifiOff size={18} color="white" />
      </View>
    </Animated.View>
  );
}
