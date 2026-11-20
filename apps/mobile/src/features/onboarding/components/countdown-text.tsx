import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Clock } from 'lucide-react-native';
import { colors, spacing, typography } from '@/theme';

interface CountdownTextProps {
  secondsRemaining: number;
  prefix?: string;
  warningThresholdSeconds?: number;
}

export function formatTime(totalSeconds: number): string {
  const mins = Math.floor(Math.max(0, totalSeconds) / 60);
  const secs = Math.max(0, totalSeconds) % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function CountdownText({
  secondsRemaining,
  prefix = 'Expires in',
  warningThresholdSeconds = 30,
}: CountdownTextProps) {
  const isWarning = secondsRemaining > 0 && secondsRemaining <= warningThresholdSeconds;
  const isExpired = secondsRemaining <= 0;

  return (
    <View style={styles.container} accessibilityRole="timer">
      {isWarning ? (
        <AlertTriangle size={13} color={colors.warning} />
      ) : (
        <Clock size={13} color={colors.textSecondary} />
      )}
      <Text style={[styles.label, isWarning && styles.warningLabel]}>
        {isExpired ? 'Code expired' : `${prefix} `}
        {!isExpired && (
          <Text style={[styles.time, isWarning && styles.warningTime]}>
            {formatTime(secondsRemaining)}
          </Text>
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  label: {
    ...typography.subhead,
    color: colors.textSecondary,
  },
  time: {
    ...typography.subhead,
    ...typography.tnum,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  warningLabel: {
    color: colors.warning,
    fontWeight: '600',
  },
  warningTime: {
    color: colors.warning,
    fontWeight: '800',
  },
});
