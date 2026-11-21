import React, { useRef } from 'react';
import { TextInput as RNTextInput } from 'react-native';
import { View, Text, Pressable } from '@/tw';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface PhoneInputProps {
  value: string; // Raw digits, e.g. "3001234567"
  onChangePhone: (raw: string, formatted: string) => void;
  error?: string | null;
  onPress?: () => void;
  autoFocus?: boolean;
}

export function formatPakistaniMobile(digits: string): string {
  const cleaned = digits.replace(/\D/g, '');
  if (cleaned.length <= 3) {
    return cleaned;
  }
  // Matches Image 1: "300 1234567" (3 digits space 7 digits)
  return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 10)}`;
}

export function cleanPhoneInput(text: string): string {
  let cleaned = text.replace(/\D/g, '');
  if (cleaned.startsWith('92')) {
    cleaned = cleaned.slice(2);
  }
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.slice(1);
  }
  return cleaned.slice(0, 10);
}

export function PakistanFlag({ width = 22, height = 15 }: { width?: number; height?: number }) {
  return (
    <View className="rounded-sm overflow-hidden border border-white/20">
      <Svg width={width} height={height} viewBox="0 0 22 15">
        {/* Dark Green Background */}
        <Rect width="22" height="15" rx="2" fill="#00401A" />
        {/* White Hoist Stripe (1/4 width) */}
        <Rect width="5.5" height="15" fill="#FFFFFF" />
        {/* Crescent */}
        <Circle cx="13.6" cy="7.5" r="3.7" fill="#FFFFFF" />
        <Circle cx="14.8" cy="6.8" r="3.2" fill="#00401A" />
        {/* 5-pointed Star tilted to upper-right */}
        <Path
          d="M 15.3 4.6 L 15.7 5.5 L 16.6 5.5 L 15.9 6.1 L 16.2 7.0 L 15.3 6.4 L 14.4 7.0 L 14.7 6.1 L 14.0 5.5 L 14.9 5.5 Z"
          fill="#FFFFFF"
        />
      </Svg>
    </View>
  );
}

export function PhoneInput({
  value,
  onChangePhone,
  error,
  onPress,
  autoFocus = false,
}: PhoneInputProps) {
  const inputRef = useRef<any>(null);

  const handleContainerPress = () => {
    inputRef.current?.focus();
    onPress?.();
  };

  const handleTextChange = (text: string) => {
    const rawDigits = cleanPhoneInput(text);
    onChangePhone(rawDigits, formatPakistaniMobile(rawDigits));
  };

  const formattedValue = formatPakistaniMobile(value);

  return (
    <View className="mb-0">
      <Pressable
        onPress={handleContainerPress}
        className={`bg-[#0F1A2E] border-[1.8px] rounded-[14px] px-4 pt-[11px] pb-[13px] shadow-md shadow-[#0284C7]/30 ${
          error ? 'border-[#EF4444] shadow-[#EF4444]/30' : 'border-[#0284C7]'
        }`}
        accessibilityRole="none"
      >
        <Text className="text-xs font-bold tracking-[0.8px] text-slate-400 mb-1.5">
          MOBILE PHONE NUMBER
        </Text>

        <View className="flex-row items-center">
          {/* Prefix with Flag, +92 and Down Arrow */}
          <View className="flex-row items-center gap-[7px]">
            <PakistanFlag width={22} height={15} />
            <Text className="text-[20.5px] font-bold text-white font-mono">
              +92
            </Text>
            <Text className="text-[8px] text-slate-500 ml-0.5 mt-0.5">▼</Text>
          </View>

          {/* Vertical Divider */}
          <View className="w-[1px] h-6 bg-white/15 mx-3" />

          {/* Native TextInput with Tabular Nums & Electric Cyan Selection */}
          <View className="flex-1 justify-center">
            <RNTextInput
              ref={inputRef}
              style={{
                fontSize: 22,
                fontWeight: '700',
                color: '#FFFFFF',
                padding: 0,
                margin: 0,
                letterSpacing: 0.5,
              }}
              value={formattedValue}
              onChangeText={handleTextChange}
              keyboardType="phone-pad"
              maxLength={12} // 10 digits + space
              placeholder="300 1234567"
              placeholderTextColor="#334155"
              selectionColor="#0284C7"
              autoFocus={autoFocus}
            />
          </View>
        </View>
      </Pressable>

      {error ? (
        <Text className="text-xs text-[#EF4444] mt-1.5 mx-1" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
