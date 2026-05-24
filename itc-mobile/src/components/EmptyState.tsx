import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { LucideIcon } from 'lucide-react-native';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center p-8 bg-slate-950/20 rounded-2xl border border-slate-900">
      <View className="w-16 h-16 bg-slate-900 rounded-full justify-center items-center mb-4 border border-slate-800">
        <Icon size={28} className="text-slate-500" />
      </View>
      <Text className="text-white font-cairoBold text-lg text-center mb-2">{title}</Text>
      <Text className="text-slate-400 font-cairo text-sm text-center mb-6 max-w-[280px] leading-5">
        {description}
      </Text>
      {actionLabel && onAction && (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          className="px-6 py-2.5 bg-blue-600 active:bg-blue-700 rounded-xl"
        >
          <Text className="text-white font-cairoBold text-sm">{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}
