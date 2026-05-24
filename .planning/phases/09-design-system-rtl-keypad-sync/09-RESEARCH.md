# Phase 9: Design System, RTL & Keypad Sync — Technical Research

## Design System & Theme Alignment (`DSYN-01`)

Tailwind CSS v4 introduces a simplified CSS-only configuration model. Instead of a `tailwind.config.js` file, all theme configuration, customizations, and font families are declared directly inside the main CSS entry point (`src/app/globals.css`) using the `@theme` directive.

### CSS variables and Theme mapping
We will synchronize the Next.js web application theme to mirror the mobile app's dark navy glassmorphic space aesthetic by default.

```css
@import "tailwindcss";

@theme inline {
  /* Brand Theme Colors */
  --color-background: #020617; /* slate-950 (60% background) */
  --color-surface: rgba(30, 41, 59, 0.7); /* hsla(217.2, 32.6%, 17.5%, 0.7) slate-800 glassmorphic card base */
  --color-primary: #3b82f6; /* Electric Royal Blue (10% primary accent) */
  --color-secondary: #eab308; /* Glowing Yellow/Gold (secondary accent) */
  --color-border: rgba(148, 163, 184, 0.15); /* hsla(217.2, 32.6%, 80.0%, 0.15) subtle borders */

  /* Functional / Status Colors */
  --color-success: #10b981; /* Safe / Paid / Present */
  --color-danger: #f43f5e; /* Reached 8 / Absent / Alert */
  --color-warning: #f59e0b; /* Alert (Session 7) */
  --color-highlight: #eab308; /* Yellow Highlighter Payout */
  
  /* Fonts */
  --font-sans: var(--font-cairo), sans-serif;
  --font-mono: var(--font-inter), monospace;
}

@layer utilities {
  .glass-card {
    background-color: var(--color-surface);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid var(--color-border);
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    border-radius: 1rem;
  }
  
  .glass-card-hover {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .glass-card-hover:hover {
    border-color: rgba(148, 163, 184, 0.25);
    background-color: rgba(30, 41, 59, 0.8);
    transform: translateY(-2px);
  }
}
```

---

## Typography, Fonts & RTL Support (`DSYN-02`)

### Right-to-Left (RTL) Layout in Next.js
Next.js supports Arabic and RTL rendering natively. We configure the root `html` element inside `src/app/layout.tsx` to include `dir="rtl"` and `lang="ar"`.
To ensure layouts respond correctly:
1. Use logical properties (`ps-*` instead of `pl-*`, `pe-*` instead of `pr-*`, `start-*` instead of `left-*`, `end-*` instead of `right-*`) so padding, margins, and borders adapt naturally.
2. The `Cairo` font variable (`--font-cairo`) will be loaded from Google Fonts and applied to `body`.

---

## Custom Reusable Web Components (`DSYN-03`)

### 1. GlassCard
A container component for dashboard items.
```tsx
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
```

### 2. StatusBadge
```tsx
import React from 'react';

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
    <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-xs font-semibold items-center justify-center ${styles} ${className}`}>
      {label}
    </span>
  );
}
```

### 3. ProgressRing (SVG-based)
```tsx
import React from 'react';

interface ProgressRingProps {
  progress: number; // 0 to 100
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
}

export function ProgressRing({
  progress,
  size = 64,
  strokeWidth = 6,
  color = '#3b82f6',
  backgroundColor = '#1e293b',
}: ProgressRingProps) {
  const normalizedProgress = Math.min(Math.max(progress, 0), 100);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (normalizedProgress / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={backgroundColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          className="transition-all duration-300 ease-in-out"
        />
      </svg>
      <span className="absolute text-slate-100 font-bold text-xs">
        {Math.round(normalizedProgress)}%
      </span>
    </div>
  );
}
```

### 4. LoadingSkeleton
```tsx
import React from 'react';

interface LoadingSkeletonProps {
  variant?: 'rect' | 'circle' | 'text';
  width?: number | string;
  height?: number | string;
  className?: string;
}

export function LoadingSkeleton({ variant = 'rect', width = '100%', height = 20, className = '' }: LoadingSkeletonProps) {
  const shapeClass = {
    rect: 'rounded-xl',
    circle: 'rounded-full',
    text: 'rounded-md',
  }[variant];

  return (
    <div
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
      className={`bg-slate-800 animate-pulse ${shapeClass} ${className}`}
    />
  );
}
```

---

## Secure PIN Authentication & Layout (`DSYN-04`)

### Phone-to-Email Auth Mapping
To utilize Supabase Auth's email/password authentication flow with custom PINs without forcing users to type a dummy email on their physical PIN login screen:
1. Receptionists, teachers, or students type their Algerian phone number (`0555123456`) and their 6-digit numeric PIN.
2. The client mapping script intercepts the submission and generates the canonical dummy email:
   ```ts
   const dummyEmail = `${phoneNumber.trim()}@itc.school`;
   ```
3. Authenticate with Supabase client-side using standard email/password:
   ```ts
   const { data, error } = await supabase.auth.signInWithPassword({
     email: dummyEmail,
     password: pinCode,
   });
   ```

### Web PIN Keypad
We implement `PinKeypad` matching the mobile design using Lucide React's `Delete` icon.

```tsx
import React from 'react';
import { Delete } from 'lucide-react';

interface PinKeypadProps {
  onKeyPress: (num: string) => void;
  onClear: () => void;
  onDelete: () => void;
  disabled?: boolean;
}

export function PinKeypad({ onKeyPress, onClear, onDelete, disabled = false }: PinKeypadProps) {
  const keys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['C', '0', 'backspace'],
  ];

  const handlePress = (key: string) => {
    if (disabled) return;
    if (key === 'C') {
      onClear();
    } else if (key === 'backspace') {
      onDelete();
    } else {
      onKeyPress(key);
    }
  };

  return (
    <div className="w-full max-w-[320px] mx-auto flex flex-col gap-4 ltr" style={{ direction: 'ltr' }}>
      {keys.map((row, rowIndex) => (
        <div key={rowIndex} className="flex justify-between w-full gap-4">
          {row.map((key) => {
            const isSpecial = key === 'C' || key === 'backspace';

            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => handlePress(key)}
                className={`w-[72px] h-[72px] rounded-full flex justify-center items-center border text-2xl font-bold cursor-pointer transition-all active:scale-95 duration-100 min-h-[48px] min-w-[48px] ${
                  isSpecial
                    ? 'bg-slate-800/40 border-slate-700/30 text-slate-300 hover:bg-slate-800/70'
                    : 'bg-slate-900 border-slate-800 text-slate-100 shadow-md hover:bg-slate-800'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {key === 'backspace' ? (
                  <Delete size={24} className="text-slate-300" />
                ) : key === 'C' ? (
                  <span className="text-red-400 font-bold">{key}</span>
                ) : (
                  key
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
```

---

## Validation Architecture

To ensure the new Next.js UI is completely robust, we will write a unit/integration test suite using **Vitest** and **React Testing Library** for the custom components and auth hooks.

### Automated Testing Strategy
1. **Component Rendering & State Tests**:
   - `GlassCard` respects intensity styles.
   - `StatusBadge` classes match the status input.
   - `ProgressRing` calculates DashOffset and displays correct percentage.
   - `PinKeypad` correctly fires callback triggers on button click.
2. **Auth Integration Test**:
   - Phone-to-Email normalization generates exact outputs (e.g. `0555123456` → `0555123456@itc.school`).
