import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';

interface StepBadgeProps {
  step: number;
  totalSteps?: number;
  label: string;
}

export function StepBadge({ step, totalSteps = 5, label }: StepBadgeProps) {
  return (
    <View style={styles.badge} accessibilityRole="text" accessibilityLabel={`Step ${step} of ${totalSteps}, ${label}`}>
      <Text style={styles.text}>
        {`STEP ${step} OF ${totalSteps} · ${label.toUpperCase()}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.accentCyanLight,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    alignSelf: 'flex-start',
  },
  text: {
    ...typography.caption,
    color: colors.accentCyan,
    fontWeight: '700',
  },
});
