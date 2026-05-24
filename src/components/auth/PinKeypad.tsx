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
    <div
      style={{ direction: 'ltr' }}
      className="w-full max-w-[320px] mx-auto flex flex-col gap-4"
      data-testid="pin-keypad"
    >
      {keys.map((row, rowIndex) => (
        <div
          key={rowIndex}
          className="flex justify-between w-full gap-4"
        >
          {row.map((key) => {
            const isBackspace = key === 'backspace';
            const isClear = key === 'C';
            const isSpecial = isBackspace || isClear;

            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => handlePress(key)}
                className={`w-[72px] h-[72px] rounded-full flex justify-center items-center border text-2xl font-bold select-none transition-all duration-100 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                  isSpecial
                    ? isClear
                      ? 'bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/20 hover:border-rose-500/40'
                      : 'bg-slate-800/40 border-slate-700/30 text-slate-300 hover:bg-slate-800/80 hover:border-slate-700/60 hover:text-amber-500'
                    : 'bg-slate-900/60 border-slate-800/70 text-slate-100 hover:bg-slate-800/60 hover:border-slate-700/50 hover:text-amber-500 shadow-md'
                }`}
                data-testid={isBackspace ? 'keypad-backspace' : isClear ? 'keypad-clear' : `keypad-${key}`}
              >
                {isBackspace ? (
                  <Delete className="w-6 h-6" />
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
