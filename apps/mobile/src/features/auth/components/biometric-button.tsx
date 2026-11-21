import React from 'react';
import { View, Text, Pressable } from '@/tw';
import { Fingerprint, ScanFace } from 'lucide-react-native';

interface BiometricButtonProps {
  onPress: () => void;
  type?: 'face' | 'fingerprint';
  label?: string;
  disabled?: boolean;
}

export function BiometricButton({
  onPress,
  type = 'face',
  label = 'Sign in with Biometrics',
  disabled = false,
}: BiometricButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`flex-row items-center justify-center gap-2.5 bg-[#142036]/70 border border-[#38BDF8]/35 rounded-xl h-12 px-4 mt-1 active:bg-[#38BDF8]/15 active:border-[#38BDF8] ${
        disabled ? 'opacity-50' : ''
      }`}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View className="w-7 h-7 rounded-full bg-[#38BDF8]/[0.12] items-center justify-center">
        {type === 'face' ? (
          <ScanFace size={20} color="#38BDF8" strokeWidth={2.2} />
        ) : (
          <Fingerprint size={20} color="#38BDF8" strokeWidth={2.2} />
        )}
      </View>
      <Text className="text-[13px] font-semibold text-white tracking-wide">{label}</Text>
    </Pressable>
  );
}
