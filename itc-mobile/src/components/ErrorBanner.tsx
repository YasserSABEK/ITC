import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { AlertCircle, RefreshCw } from 'lucide-react-native';

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorBanner({ message, onRetry, className = '' }: ErrorBannerProps) {
  return (
    <View className={`bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 flex-row items-center justify-between gap-3 ${className}`}>
      <View className="flex-row items-center flex-1 gap-3">
        <AlertCircle size={20} className="text-rose-400" />
        <Text className="text-rose-200 font-cairo text-sm text-right flex-1 leading-5">
          {message}
        </Text>
      </View>
      {onRetry && (
        <Pressable
          onPress={onRetry}
          style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
          className="bg-rose-500/25 active:bg-rose-500/40 p-2 rounded-lg justify-center items-center"
        >
          <RefreshCw size={14} className="text-rose-300" />
        </Pressable>
      )}
    </View>
  );
}
