import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { ProgressRing } from './ProgressRing';

describe('ProgressRing Component', () => {
  test('renders correct percentage text', () => {
    render(<ProgressRing progress={75} />);
    expect(screen.getByText('75%')).toBeInTheDocument();
  });

  test('caps progress values between 0 and 100', () => {
    render(<ProgressRing progress={150} />);
    expect(screen.getByText('100%')).toBeInTheDocument();
  });
});
