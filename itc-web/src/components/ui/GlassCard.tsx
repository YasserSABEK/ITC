import React from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  intensity?: 'low' | 'medium' | 'high';
}

export function GlassCard({ children, intensity = 'medium', className = '', ...props }: GlassCardProps) {
  const opacityClass = {
    low: 'bg-slate-900/40 border-slate-800/40',
    medium: 'bg-slate-900/60 border-slate-800/70',
    high: 'bg-slate-900/85 border-slate-800/90',
  }[intensity];

  return (
    <div
      {...props}
      className={`rounded-2xl border p-4 shadow-xl backdrop-blur-md transition-all duration-200 ${opacityClass} border-slate-800/50 ${className}`}
    >
      {children}
    </div>
  );
}
