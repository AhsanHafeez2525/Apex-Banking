import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle, ShieldAlert } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';

interface LockoutTimerBannerProps {
  attemptsRemaining: number;
  maxAttempts?: number;
  lockoutActive?: boolean;
  secondsRemaining?: number;
}

export function LockoutTimerBanner({
  attemptsRemaining,
  maxAttempts = 5,
  lockoutActive = false,
  secondsRemaining = 0,
}: LockoutTimerBannerProps) {
  if (lockoutActive) {
    const minutes = Math.floor(secondsRemaining / 60);
    const secs = secondsRemaining % 60;
    const formatted = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    return (
      <View style={[styles.banner, styles.bannerDanger]}>
        <ShieldAlert size={18} color={colors.error} />
        <View style={styles.textCol}>
          <Text style={styles.titleDanger}>Account Temporarily Locked</Text>
          <Text style={styles.descDanger}>
            Too many invalid attempts. Try again in{' '}
            <Text style={styles.boldTimer}>{formatted}</Text> (AUTH-1).
          </Text>
        </View>
      </View>
    );
  }

  if (attemptsRemaining < maxAttempts) {
    return (
      <View style={[styles.banner, styles.bannerWarning]}>
        <AlertCircle size={18} color={colors.warning} />
        <View style={styles.textCol}>
          <Text style={styles.titleWarning}>
            {attemptsRemaining} of {maxAttempts} Attempts Remaining
          </Text>
          <Text style={styles.descWarning}>
            5 consecutive failed attempts will lock your account for 30 minutes.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.bannerSubtle}>
      <Text style={styles.descSubtle}>
        Hardware Enclave Protected · 5 attempts before 30-min lockout
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.sm,
    borderRadius: radius.md,
    marginVertical: spacing.xs,
  },
  bannerSubtle: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  descSubtle: {
    fontSize: 11,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  bannerWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  bannerDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  textCol: {
    flex: 1,
  },
  titleWarning: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.warning,
  },
  descWarning: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  titleDanger: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.error,
  },
  descDanger: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  boldTimer: {
    fontWeight: '700',
    color: colors.foreground,
    fontVariant: ['tabular-nums'],
  },
});
