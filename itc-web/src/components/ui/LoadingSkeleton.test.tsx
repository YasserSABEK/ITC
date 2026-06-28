import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { LoadingSkeleton } from './LoadingSkeleton';

describe('LoadingSkeleton Component', () => {
  test('renders skeleton container correctly', () => {
    render(<LoadingSkeleton data-testid="skel" />);
    expect(screen.getByTestId('skel')).toBeInTheDocument();
  });

  test('applies appropriate variant class name', () => {
    render(<LoadingSkeleton variant="circle" data-testid="skel-circle" />);
    expect(screen.getByTestId('skel-circle')).toHaveClass('rounded-full');
  });
});
