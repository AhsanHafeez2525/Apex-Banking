import React, { useRef, useState } from 'react';
import { TextInput as RNTextInput } from 'react-native';
import { View, Text, Pressable } from '@/tw';
import { Eye, EyeOff } from 'lucide-react-native';

interface PinDotsInputProps {
  value: string;
  onChangePin: (pin: string) => void;
  length?: number;
  label?: string;
  error?: string | null;
  allowVisibilityToggle?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function PinDotsInput({
  value,
  onChangePin,
  length = 6,
  label = '6-Digit Security MPIN',
  error,
  allowVisibilityToggle = true,
  disabled = false,
  autoFocus = false,
}: PinDotsInputProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<any>(null);

  const cleanDigits = value.replace(/\D/g, '').slice(0, length);

  const handleBoxPress = () => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  };

  return (
    <View className="my-2">
      <View className="flex-row justify-between items-center mb-1.5">
        <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</Text>
        {allowVisibilityToggle && (
          <Pressable
            onPress={() => setIsVisible((prev) => !prev)}
            className="flex-row items-center gap-1 py-0.5 px-1 active:opacity-75"
            accessibilityRole="button"
            accessibilityLabel={isVisible ? 'Hide PIN' : 'Show PIN'}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {isVisible ? (
              <EyeOff size={16} color="#94A3B8" />
            ) : (
              <Eye size={16} color="#94A3B8" />
            )}
            <Text className="text-[11px] text-slate-400 font-medium">{isVisible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        )}
      </View>

      {/* Hidden real input */}
      <RNTextInput
        ref={inputRef}
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
        value={cleanDigits}
        onChangeText={(text) => onChangePin(text.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        maxLength={length}
        secureTextEntry={!isVisible}
        editable={!disabled}
        autoFocus={autoFocus}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        accessibilityLabel={label}
      />

      {/* Visual Cells */}
      <Pressable onPress={handleBoxPress} className="flex-row justify-between gap-2">
        {Array.from({ length }).map((_, index) => {
          const char = cleanDigits[index];
          const isFilled = char !== undefined;
          const isCurrentActive = isFocused && index === cleanDigits.length;

          let cellClass =
            'flex-1 h-[52px] rounded-xl border-[1.5px] items-center justify-center bg-[#142036]/85 border-white/[0.08]';
          if (error) {
            cellClass =
              'flex-1 h-[52px] rounded-xl border-[1.5px] items-center justify-center bg-[#EF4444]/15 border-[#EF4444]';
          } else if (isCurrentActive) {
            cellClass =
              'flex-1 h-[52px] rounded-xl border-[1.5px] items-center justify-center bg-[#1C2C4A]/95 border-[#F59E0B] shadow-sm shadow-[#F59E0B]';
          } else if (isFilled) {
            cellClass =
              'flex-1 h-[52px] rounded-xl border-[1.5px] items-center justify-center bg-[#142036]/95 border-[#F59E0B]/40';
          }

          return (
            <View key={index} className={cellClass}>
              {isFilled ? (
                isVisible ? (
                  <Text className="text-xl font-bold text-white">{char}</Text>
                ) : (
                  <View className="w-3 h-3 rounded-full bg-[#F59E0B]" />
                )
              ) : isCurrentActive ? (
                <View className="w-0.5 h-[22px] bg-[#F59E0B]" />
              ) : null}
            </View>
          );
        })}
      </Pressable>

      {error ? <Text className="text-xs text-[#EF4444] mt-1 font-medium">{error}</Text> : null}
    </View>
  );
}
