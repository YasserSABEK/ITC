import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { GlassCard } from './GlassCard';

describe('GlassCard Component', () => {
  test('renders children correctly', () => {
    render(<GlassCard>Hello World</GlassCard>);
    expect(screen.getByText('Hello World')).toBeInTheDocument();
  });

  test('applies intensity classes correctly', () => {
    const { container } = render(<GlassCard intensity="high">Test Card</GlassCard>);
    expect(container.firstChild).toHaveClass('bg-slate-900/85');
  });
});
