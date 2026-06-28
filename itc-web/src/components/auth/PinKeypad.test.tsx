import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { PinKeypad } from './PinKeypad';

describe('PinKeypad Component', () => {
  test('renders keypad container and buttons correctly', () => {
    const handleKeyPress = vi.fn();
    const handleClear = vi.fn();
    const handleDelete = vi.fn();

    render(
      <PinKeypad
        onKeyPress={handleKeyPress}
        onClear={handleClear}
        onDelete={handleDelete}
      />
    );

    expect(screen.getByTestId('pin-keypad')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();
  });

  test('triggers callbacks on keypress, clear, and backspace clicks', () => {
    const handleKeyPress = vi.fn();
    const handleClear = vi.fn();
    const handleDelete = vi.fn();

    render(
      <PinKeypad
        onKeyPress={handleKeyPress}
        onClear={handleClear}
        onDelete={handleDelete}
      />
    );

    fireEvent.click(screen.getByText('5'));
    expect(handleKeyPress).toHaveBeenCalledWith('5');

    fireEvent.click(screen.getByText('C'));
    expect(handleClear).toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('keypad-backspace'));
    expect(handleDelete).toHaveBeenCalled();
  });
});
