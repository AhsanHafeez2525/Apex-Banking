import React from 'react';
import { StyleSheet, ActivityIndicator } from 'react-native';
import { View, Text, Pressable } from '@/tw';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
  className?: string;
  height?: number;
  borderRadius?: number;
}

export const GradientButton: React.FC<GradientButtonProps> = ({
  title,
  onPress,
  disabled = false,
  loading = false,
  loadingText,
  icon,
  className = '',
  height = 56,
  borderRadius = 16,
}) => {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        {
          height,
          borderRadius,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isDisabled ? 0.65 : pressed ? 0.9 : 1,
          ...(pressed ? { transform: [{ scale: 0.99 }] } : {}),
          shadowColor: '#F59E0B',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 12,
          elevation: 6,
        },
      ]}
      className={className}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {/* Signature Amber-to-Cyan Gradient background (matching design prototype) */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="signatureBtnGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#F59E0B" />
              <Stop offset="100%" stopColor="#38BDF8" />
            </LinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            rx={borderRadius}
            fill="url(#signatureBtnGrad)"
          />
        </Svg>
      </View>

      {/* Button Content (Dark #090E17 text with extra bold styling) */}
      {loading ? (
        <View className="flex-row items-center justify-center">
          <ActivityIndicator size="small" color="#090E17" />
          {loadingText ? (
            <Text className="text-[#090E17] font-black text-sm uppercase tracking-wider ml-2">
              {loadingText}
            </Text>
          ) : null}
        </View>
      ) : (
        <View className="flex-row items-center justify-center">
          {icon ? <View className="mr-2">{icon}</View> : null}
          <Text className="text-[#090E17] font-black text-sm uppercase tracking-wider">
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
};
