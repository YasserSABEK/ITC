import React from 'react';

interface LoadingSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'rect' | 'circle' | 'text';
  width?: number | string;
  height?: number | string;
}

export function LoadingSkeleton({
  variant = 'rect',
  width = '100%',
  height = 20,
  className = '',
  ...props
}: LoadingSkeletonProps) {
  const shapeClass = {
    rect: 'rounded-xl',
    circle: 'rounded-full',
    text: 'rounded-md',
  }[variant];

  return (
    <div
      data-testid="loading-skeleton"
      {...props}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
      className={`bg-slate-800 animate-pulse ${shapeClass} ${className}`}
    />
  );
}
