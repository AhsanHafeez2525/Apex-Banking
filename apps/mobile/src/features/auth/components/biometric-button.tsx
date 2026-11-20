import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Fingerprint, ScanFace } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';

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
      style={({ pressed }) => [
        styles.button,
        pressed && styles.buttonPressed,
        disabled && styles.buttonDisabled,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.iconCircle}>
        {type === 'face' ? (
          <ScanFace size={20} color={colors.accentCyan} strokeWidth={2.2} />
        ) : (
          <Fingerprint size={20} color={colors.accentCyan} strokeWidth={2.2} />
        )}
      </View>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(20, 32, 54, 0.70)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    borderRadius: radius.md,
    height: 48,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
  },
  buttonPressed: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderColor: colors.accentCyan,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.foreground,
    letterSpacing: 0.2,
  },
});
