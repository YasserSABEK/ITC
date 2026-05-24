import React from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { Search, X } from 'lucide-react-native';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
}

export function SearchBar({ value, onChangeText, placeholder = 'بحث...', onClear }: SearchBarProps) {
  const handleClear = () => {
    onChangeText('');
    if (onClear) onClear();
  };

  return (
    <View className="relative w-full flex-row items-center border border-slate-800 bg-slate-900/80 rounded-xl px-3 py-2">
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#64748b"
        className="flex-1 text-white font-cairo text-right text-sm p-0 mr-2"
        style={{ writingDirection: 'rtl' }}
      />
      <View className="flex-row items-center">
        {value.length > 0 && (
          <Pressable onPress={handleClear} className="p-1 active:opacity-60 mr-1">
            <X size={16} color="#64748b" />
          </Pressable>
        )}
        <Search size={16} color="#64748b" />
      </View>
    </View>
  );
}
