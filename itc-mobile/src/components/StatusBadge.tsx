import React from 'react';
import { View, Text } from 'react-native';

export type BadgeStatus = 'success' | 'active' | 'warning' | 'pending' | 'danger' | 'error' | 'neutral';

interface StatusBadgeProps {
  status: BadgeStatus;
  label: string;
  className?: string;
}

export function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  const styles = {
    success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
    active: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    warning: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
    pending: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
    danger: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
    error: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
    neutral: 'bg-slate-500/10 border-slate-500/30 text-slate-400',
  }[status];

  return (
    <View className={`px-2.5 py-0.5 rounded-full border items-center justify-center self-start ${styles} ${className}`}>
      <Text className="text-xs font-cairoBold tracking-wide" style={{ color: 'inherit' as any }}>
        {label}
      </Text>
    </View>
  );
}
