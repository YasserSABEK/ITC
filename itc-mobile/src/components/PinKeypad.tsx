import React from 'react';
import { View, Text, Pressable, I18nManager } from 'react-native';
import { Delete } from 'lucide-react-native';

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
    <View 
      style={{ direction: 'ltr' }}
      className="w-full max-w-[320px] mx-auto flex flex-col gap-4"
    >
      {keys.map((row, rowIndex) => (
        <View 
          key={rowIndex} 
          style={{ flexDirection: 'row', direction: 'ltr' }}
          className="justify-between w-full"
        >
          {row.map((key) => {
            const isSpecial = key === 'C' || key === 'backspace';

            return (
              <Pressable
                key={key}
                disabled={disabled}
                onPress={() => handlePress(key)}
                style={({ pressed }) => [
                  {
                    transform: [{ scale: pressed ? 0.92 : 1.0 }],
                    opacity: disabled ? 0.5 : 1,
                  },
                ]}
                className={`w-[72px] h-[72px] rounded-full justify-center items-center border min-h-[48px] min-w-[48px] ${
                  isSpecial
                    ? 'bg-slate-100/10 border-slate-700/30'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm'
                }`}
              >
                {({ pressed }) => {
                  if (key === 'backspace') {
                    return (
                      <Delete
                        size={24}
                        className={pressed ? 'text-blue-500' : 'text-slate-600 dark:text-slate-300'}
                      />
                    );
                  }

                  if (key === 'C') {
                    return (
                      <Text
                        className={`text-lg font-cairoBold ${
                          pressed ? 'text-red-500' : 'text-red-500/80 dark:text-red-400'
                        }`}
                      >
                        {key}
                      </Text>
                    );
                  }

                  return (
                    <Text
                      className={`text-2xl font-cairoBold ${
                        pressed ? 'text-blue-500' : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {key}
                    </Text>
                  );
                }}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
