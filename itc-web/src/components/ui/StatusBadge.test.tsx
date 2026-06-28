import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge Component', () => {
  test('renders text correctly', () => {
    render(<StatusBadge status="success" label="نشط" />);
    expect(screen.getByText('نشط')).toBeInTheDocument();
  });

  test('applies proper classes for success', () => {
    const { container } = render(<StatusBadge status="success" label="نشط" />);
    expect(container.firstChild).toHaveClass('text-emerald-400');
  });

  test('applies proper classes for danger', () => {
    const { container } = render(<StatusBadge status="danger" label="غائب" />);
    expect(container.firstChild).toHaveClass('text-rose-400');
  });
});
