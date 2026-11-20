import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';

interface StepBadgeProps {
  step: number | string;
  totalSteps?: number;
  label?: string;
  variant?: 'primary' | 'gold' | 'warning';
}

export function StepBadge({ step, totalSteps = 5, label, variant = 'primary' }: StepBadgeProps) {
  const displayText = label
    ? `STEP ${step} OF ${totalSteps} · ${label.toUpperCase()}`
    : `STEP ${step} OF ${totalSteps}`;

  const isGold = variant === 'gold';
  const isWarning = variant === 'warning';

  return (
    <View
      style={[
        styles.badge,
        isGold && styles.badgeGold,
        isWarning && styles.badgeWarning,
      ]}
      accessibilityRole="text"
      accessibilityLabel={label ? `Step ${step} of ${totalSteps}, ${label}` : `Step ${step} of ${totalSteps}`}
    >
      <Text
        style={[
          styles.text,
          isGold && styles.textGold,
          isWarning && styles.textWarning,
        ]}
      >
        {displayText}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(2, 132, 199, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    alignSelf: 'flex-start',
  },
  badgeGold: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  badgeWarning: {
    backgroundColor: 'rgba(251, 191, 36, 0.15)',
    borderColor: 'rgba(251, 191, 36, 0.4)',
  },
  text: {
    fontSize: 11,
    color: '#38BDF8',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  textGold: {
    color: '#F59E0B',
  },
  textWarning: {
    color: '#FBBF24',
  },
});
