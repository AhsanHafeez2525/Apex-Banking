import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';

interface StepBadgeProps {
  step: number;
  totalSteps?: number;
  label?: string;
}

export function StepBadge({ step, totalSteps = 5, label }: StepBadgeProps) {
  const displayText = label
    ? `STEP ${step} OF ${totalSteps} · ${label.toUpperCase()}`
    : `STEP ${step} OF ${totalSteps}`;

  return (
    <View
      style={styles.badge}
      accessibilityRole="text"
      accessibilityLabel={label ? `Step ${step} of ${totalSteps}, ${label}` : `Step ${step} of ${totalSteps}`}
    >
      <Text style={styles.text}>{displayText}</Text>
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
  text: {
    fontSize: 11,
    color: '#38BDF8',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
});
