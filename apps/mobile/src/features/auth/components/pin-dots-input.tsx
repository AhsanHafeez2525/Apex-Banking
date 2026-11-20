import React, { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';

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
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {allowVisibilityToggle && (
          <Pressable
            onPress={() => setIsVisible((prev) => !prev)}
            style={styles.visibilityButton}
            accessibilityRole="button"
            accessibilityLabel={isVisible ? 'Hide PIN' : 'Show PIN'}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {isVisible ? (
              <EyeOff size={16} color={colors.textSecondary} />
            ) : (
              <Eye size={16} color={colors.textSecondary} />
            )}
            <Text style={styles.visibilityText}>{isVisible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        )}
      </View>

      {/* Hidden real input */}
      <TextInput
        ref={inputRef}
        style={styles.hiddenInput}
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
      <Pressable onPress={handleBoxPress} style={styles.cellsRow}>
        {Array.from({ length }).map((_, index) => {
          const char = cleanDigits[index];
          const isFilled = char !== undefined;
          const isCurrentActive = isFocused && index === cleanDigits.length;

          return (
            <View
              key={index}
              style={[
                styles.cell,
                isFilled && styles.cellFilled,
                isCurrentActive && styles.cellActive,
                error && styles.cellError,
              ]}
            >
              {isFilled ? (
                isVisible ? (
                  <Text style={styles.cellDigitText}>{char}</Text>
                ) : (
                  <View style={styles.pinDot} />
                )
              ) : isCurrentActive ? (
                <View style={styles.cursor} />
              ) : null}
            </View>
          );
        })}
      </Pressable>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  visibilityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  visibilityText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  cellsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  cell: {
    flex: 1,
    height: 52,
    backgroundColor: colors.cardInput,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellFilled: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
    backgroundColor: 'rgba(20, 32, 54, 0.95)',
  },
  cellActive: {
    borderColor: colors.accentGold,
    backgroundColor: 'rgba(28, 44, 74, 0.95)',
    shadowColor: colors.accentGold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  cellError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  pinDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.accentGold,
  },
  cellDigitText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.foreground,
    fontVariant: ['tabular-nums'],
  },
  cursor: {
    width: 2,
    height: 22,
    backgroundColor: colors.accentGold,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginTop: spacing.xs,
    fontWeight: '500',
  },
});
