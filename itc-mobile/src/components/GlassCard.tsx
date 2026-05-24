import React from 'react';
import { View, ViewProps } from 'react-native';

interface GlassCardProps extends ViewProps {
  children: React.ReactNode;
  intensity?: 'low' | 'medium' | 'high';
}

export function GlassCard({ children, intensity = 'medium', style, className = '', ...props }: GlassCardProps) {
  const opacityClass = {
    low: 'bg-slate-900/40 border-slate-800/40',
    medium: 'bg-slate-900/60 border-slate-800/70',
    high: 'bg-slate-900/85 border-slate-800/90',
  }[intensity];

  return (
    <View
      {...props}
      style={style}
      className={`rounded-2xl border p-4 shadow-xl backdrop-blur-md ${opacityClass} ${className}`}
    >
      {children}
    </View>
  );
}
