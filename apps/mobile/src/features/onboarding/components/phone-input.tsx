import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';

interface PhoneInputProps {
  value: string; // Raw digits, e.g. "3001234567"
  onChangePhone: (raw: string, formatted: string) => void;
  error?: string | null;
  onPress?: () => void;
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
    <View style={styles.flagWrapper}>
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
}: PhoneInputProps) {
  const [cursorVisible, setCursorVisible] = useState(true);

  // Blinking cursor effect matching Image 1
  useEffect(() => {
    const timer = setInterval(() => {
      setCursorVisible((prev) => !prev);
    }, 600);
    return () => clearInterval(timer);
  }, []);

  const formattedValue = formatPakistaniMobile(value);

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={onPress}
        style={[
          styles.container,
          Boolean(error) && styles.containerError,
        ]}
        accessibilityRole="none"
      >
        <Text style={styles.label}>MOBILE PHONE NUMBER</Text>

        <View style={styles.inputRow}>
          {/* Prefix with Flag, +92 and Down Arrow */}
          <View style={styles.prefixGroup}>
            <PakistanFlag width={22} height={15} />
            <Text style={styles.prefixText}>+92</Text>
            <Text style={styles.arrowIcon}>▼</Text>
          </View>

          {/* Vertical Divider */}
          <View style={styles.divider} />

          {/* Formatted Number Display with Electric Cyan Cursor */}
          <View style={styles.numberContainer}>
            {value.length > 0 ? (
              <View style={styles.valueRow}>
                <Text style={styles.numberText}>{formattedValue}</Text>
                <Text
                  style={[
                    styles.cursor,
                    { opacity: cursorVisible ? 1 : 0 },
                  ]}
                >
                  |
                </Text>
                {value.length === 1 && (
                  <Text style={styles.placeholder}>00 1234567</Text>
                )}
              </View>
            ) : (
              <View style={styles.valueRow}>
                <Text style={styles.numberText}>3</Text>
                <Text
                  style={[
                    styles.cursor,
                    { opacity: cursorVisible ? 1 : 0 },
                  ]}
                >
                  |
                </Text>
                <Text style={styles.placeholder}>00 1234567</Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>

      {error ? (
        <Text style={styles.errorText} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  container: {
    backgroundColor: '#0F1A2E',
    borderWidth: 1.8,
    borderColor: '#0284C7',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  containerError: {
    borderColor: colors.error,
    shadowColor: colors.error,
  },
  label: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#94A3B8',
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  prefixGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  flagWrapper: {
    borderRadius: 2,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  prefixText: {
    fontSize: 19,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  arrowIcon: {
    fontSize: 8,
    color: '#64748B',
    marginLeft: 2,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginHorizontal: 12,
  },
  numberContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  numberText: {
    fontSize: 21,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  placeholder: {
    fontSize: 21,
    fontWeight: '700',
    color: '#334155',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  cursor: {
    fontSize: 22,
    fontWeight: '300',
    color: '#0284C7',
    marginLeft: 1,
    marginTop: -2,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginTop: 6,
    marginHorizontal: 4,
  },
});
