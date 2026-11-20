import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Check, ShieldAlert, ShieldCheck, X } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';
import { PinValidationResult } from '../types';

interface PasswordRulesChecklistProps {
  validation: PinValidationResult;
  showConfirmCheck?: boolean;
  showDifferentFromCurrentCheck?: boolean;
}

export function PasswordRulesChecklist({
  validation,
  showConfirmCheck = true,
  showDifferentFromCurrentCheck = false,
}: PasswordRulesChecklistProps) {
  const rules = [
    {
      id: 'length',
      label: 'Exactly 6 numeric digits',
      valid: validation.lengthValid,
    },
    {
      id: 'noSequential',
      label: 'No sequential digits (e.g., 123456 or 654321)',
      valid: validation.noSequential,
    },
    {
      id: 'noRepetitive',
      label: 'No repeating digits (e.g., 111111)',
      valid: validation.noRepetitive,
    },
  ];

  if (showDifferentFromCurrentCheck) {
    rules.push({
      id: 'differentFromCurrent',
      label: 'Must be different from your current PIN',
      valid: validation.differentFromCurrent ?? false,
    });
  }

  if (showConfirmCheck) {
    rules.push({
      id: 'match',
      label: 'New PIN and Confirm PIN match',
      valid: validation.matchesConfirm ?? false,
    });
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <ShieldCheck size={16} color={colors.accentGold} />
        <Text style={styles.headerTitle}>Institutional PIN Standards (AUTH-1)</Text>
      </View>

      <View style={styles.rulesList}>
        {rules.map((rule) => {
          return (
            <View key={rule.id} style={styles.ruleRow}>
              <View
                style={[
                  styles.statusIcon,
                  rule.valid ? styles.statusIconValid : styles.statusIconPending,
                ]}
              >
                {rule.valid ? (
                  <Check size={12} color={colors.success} strokeWidth={3} />
                ) : (
                  <View style={styles.uncheckDot} />
                )}
              </View>
              <Text
                style={[
                  styles.ruleLabel,
                  rule.valid && styles.ruleLabelValid,
                ]}
              >
                {rule.label}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.argonFooter}>
        <Text style={styles.argonText}>
          Protected with Argon2id cryptographic hashing on hardware security module (HSM).
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(20, 32, 54, 0.75)',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.foreground,
    letterSpacing: 0.2,
  },
  rulesList: {
    gap: 6,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIconValid: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusIconPending: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  uncheckDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.textTertiary,
  },
  ruleLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '400',
    flex: 1,
  },
  ruleLabelValid: {
    color: colors.foreground,
    fontWeight: '500',
  },
  argonFooter: {
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  argonText: {
    fontSize: 11,
    color: colors.textTertiary,
    lineHeight: 15,
  },
});
