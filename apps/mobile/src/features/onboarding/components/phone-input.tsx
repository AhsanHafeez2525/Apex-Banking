import React, { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Delete } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';

interface PhoneInputProps {
  value: string; // Clean raw 10 digits, e.g. "3001234567"
  onChangePhone: (raw: string, formatted: string) => void;
  error?: string | null;
  autoFocus?: boolean;
}

export function formatPakistaniMobile(digits: string): string {
  // Expected raw: up to 10 digits starting with 3 (e.g. 3001234567)
  const cleaned = digits.replace(/\D/g, '');
  if (cleaned.length <= 3) {
    return cleaned;
  }
  if (cleaned.length <= 6) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3)}`;
  }
  return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6, 10)}`;
}

export function cleanPhoneInput(text: string): string {
  let cleaned = text.replace(/\D/g, '');
  // If user pasted +92 or 92 at beginning, strip it
  if (cleaned.startsWith('92')) {
    cleaned = cleaned.slice(2);
  }
  // If user included leading 0 (e.g. 0300...), strip it
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.slice(1);
  }
  return cleaned.slice(0, 10);
}

export function PhoneInput({
  value,
  onChangePhone,
  error,
  autoFocus = true,
}: PhoneInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<any>(null);

  const handleChangeText = (text: string) => {
    const raw = cleanPhoneInput(text);
    const formatted = formatPakistaniMobile(raw);
    onChangePhone(raw, formatted);
  };

  const handleClear = () => {
    onChangePhone('', '');
    inputRef.current?.focus();
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={() => inputRef.current?.focus()}
        style={[
          styles.container,
          isFocused && styles.containerFocused,
          Boolean(error) && styles.containerError,
        ]}
        accessibilityRole="none"
      >
        <Text style={styles.label}>MOBILE PHONE NUMBER</Text>

        <View style={styles.inputRow}>
          {/* Fixed +92 Prefix Pill */}
          <View style={styles.prefixPill}>
            <Text style={styles.flag}>🇵🇰</Text>
            <Text style={styles.prefixText}>+92</Text>
            <Text style={styles.arrowIcon}>▼</Text>
          </View>

          {/* Formatted Number Input */}
          <TextInput
            ref={inputRef}
            style={styles.textInput}
            value={formatPakistaniMobile(value)}
            onChangeText={handleChangeText}
            placeholder="300 123 4567"
            placeholderTextColor={colors.textTertiary}
            keyboardType="number-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            maxLength={12} // "300 123 4567" has 12 chars with spaces
            autoFocus={autoFocus}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            accessibilityLabel="Pakistani mobile phone number"
            accessibilityHint="Enter your 10-digit mobile number starting with 3"
          />

          {value.length > 0 && (
            <Pressable
              onPress={handleClear}
              hitSlop={8}
              style={styles.clearBtn}
              accessibilityRole="button"
              accessibilityLabel="Clear mobile number"
            >
              <Delete size={16} color={colors.textSecondary} />
            </Pressable>
          )}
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
    marginBottom: spacing.sm,
  },
  container: {
    backgroundColor: colors.cardInput,
    borderWidth: 1.5,
    borderColor: colors.cardBorderElevated,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  containerFocused: {
    borderColor: colors.cardBorderFocus,
    backgroundColor: 'rgba(28, 44, 74, 0.95)',
    shadowColor: colors.accentBlue,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  containerError: {
    borderColor: colors.error,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xxs,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  prefixPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.sm,
    borderRightWidth: 1,
    borderRightColor: colors.cardBorderElevated,
    marginRight: spacing.sm,
  },
  flag: {
    fontSize: 14,
  },
  prefixText: {
    ...typography.headline,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  arrowIcon: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 8,
  },
  textInput: {
    flex: 1,
    ...typography.title2,
    ...typography.tnum,
    color: colors.textPrimary,
    fontWeight: '700',
    paddingVertical: spacing.xs,
  },
  clearBtn: {
    padding: spacing.xs,
  },
  errorText: {
    ...typography.footnote,
    color: colors.error,
    marginTop: spacing.xs,
    marginHorizontal: spacing.xs,
  },
});
