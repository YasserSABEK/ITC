import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import LoginPage from './page';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

// Mock supabase client
vi.mock('@/utils/supabase/client', () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: vi.fn(),
    },
  }),
}));

describe('LoginPage Component', () => {
  test('renders phone number screen first', () => {
    render(<LoginPage />);
    expect(screen.getByText('رقم الهاتف المحمول')).toBeInTheDocument();
  });

  test('transitions to PIN keypad screen when valid phone is entered and submitted', () => {
    render(<LoginPage />);
    const phoneInput = screen.getByPlaceholderText('0555123456');
    const submitButton = screen.getByText('متابعة');

    fireEvent.change(phoneInput, { target: { value: '0555123456' } });
    fireEvent.click(submitButton);

    expect(screen.getByText('تغيير رقم الهاتف')).toBeInTheDocument();
  });
});
