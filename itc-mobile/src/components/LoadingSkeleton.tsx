import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';

interface LoadingSkeletonProps {
  variant?: 'rect' | 'circle' | 'text';
  width?: number | string;
  height?: number | string;
  className?: string;
}

export function LoadingSkeleton({ variant = 'rect', width = '100%', height = 20, className = '' }: LoadingSkeletonProps) {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();

    return () => animation.stop();
  }, [pulseAnim]);

  const shapeClass = {
    rect: 'rounded-xl',
    circle: 'rounded-full',
    text: 'rounded-md',
  }[variant];

  return (
    <Animated.View
      style={{
        width: width as any,
        height: height as any,
        opacity: pulseAnim,
      }}
      className={`bg-slate-800 ${shapeClass} ${className}`}
    />
  );
}
