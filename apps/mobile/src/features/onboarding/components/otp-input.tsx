import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';

interface OtpInputProps {
  length?: number;
  value: string;
  onChangeCode: (code: string) => void;
  onComplete?: (code: string) => void;
  error?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function OtpInput({
  length = 6,
  value,
  onChangeCode,
  onComplete,
  error,
  disabled = false,
  autoFocus = true,
}: OtpInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<any>(null);

  const cleanDigits = value.replace(/\D/g, '').slice(0, length);

  const handleChangeText = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    onChangeCode(digits);
    if (digits.length === length && onComplete) {
      onComplete(digits);
    }
  };

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  return (
    <View style={styles.wrapper}>
      {/* Hidden real input that captures system keyboard & iOS oneTimeCode / Android SMS autofill */}
      <TextInput
        ref={inputRef}
        style={styles.hiddenInput}
        value={cleanDigits}
        onChangeText={handleChangeText}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        editable={!disabled}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        accessibilityLabel={`Verification code, ${length} digits, ${cleanDigits.length} entered`}
      />

      {/* 6 Visual Cell Indicators */}
      <Pressable
        onPress={() => inputRef.current?.focus()}
        style={styles.cellsRow}
        accessibilityRole="none"
      >
        {Array.from({ length }).map((_, index) => {
          const digit = cleanDigits[index];
          const isCurrentActive = isFocused && cleanDigits.length === index;
          const isFilled = Boolean(digit);
          const hasError = Boolean(error);

          return (
            <View
              key={index}
              style={[
                styles.cell,
                isFilled && styles.cellFilled,
                isCurrentActive && styles.cellActive,
                hasError && styles.cellError,
              ]}
            >
              {digit ? (
                <Text style={[styles.digitText, hasError && styles.digitTextError]}>
                  {digit}
                </Text>
              ) : isCurrentActive ? (
                <View style={styles.cursor} />
              ) : (
                <View style={styles.emptyDot} />
              )}
            </View>
          );
        })}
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
    marginVertical: spacing.sm,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  cellsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  cell: {
    flex: 1,
    height: 52,
    maxWidth: 48,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.cardBorderElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellFilled: {
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    borderColor: colors.accentBlue,
  },
  cellActive: {
    borderColor: colors.accentCyan,
    backgroundColor: 'rgba(56, 189, 248, 0.10)',
    shadowColor: colors.accentCyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 3,
  },
  cellError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  digitText: {
    ...typography.title1,
    ...typography.tnum,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  digitTextError: {
    color: colors.error,
  },
  emptyDot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.cardBorderElevated,
  },
  cursor: {
    width: 2,
    height: 22,
    backgroundColor: colors.accentCyan,
    borderRadius: 1,
  },
  errorText: {
    ...typography.subhead,
    color: colors.error,
    marginTop: spacing.sm,
    textAlign: 'center',
    fontWeight: '600',
  },
});
