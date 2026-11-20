import React, { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { Headphones, Lock } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { formatTime } from '../components/countdown-text';

export function OtpLockedScreen() {
  const router = useRouter();
  const [secondsRemaining, setSecondsRemaining] = useState(15 * 60); // 15-min lockout per ONB-1

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleReturnWelcome = () => {
    router.replace('/(auth)/welcome' as any);
  };

  const handleContactSupport = () => {
    // Open in-app support or FAQ
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      <View style={styles.container}>
        <View style={styles.content}>
          {/* Lock Icon Box with Glow */}
          <View style={styles.iconCircle}>
            <Lock size={32} color={colors.accentGold} strokeWidth={2.2} />
          </View>

          <Text style={styles.title}>Too Many Attempts</Text>

          <Text style={styles.subtitle}>
            For your security, mobile verification has been temporarily locked.
            Please wait for the timer to expire before requesting a new code.
          </Text>

          {/* Countdown Display Card */}
          <View style={styles.timerCard}>
            <Text style={styles.timerLabel}>TRY AGAIN IN</Text>
            <Text style={styles.timerValue}>
              {formatTime(secondsRemaining)}
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.footer}>
          <Pressable
            onPress={handleReturnWelcome}
            style={styles.primaryBtn}
            accessibilityRole="button"
            accessibilityLabel="Return to Welcome"
          >
            <Text style={styles.primaryBtnText}>RETURN TO WELCOME</Text>
          </Pressable>

          <Pressable
            onPress={handleContactSupport}
            style={styles.supportBtn}
            accessibilityRole="button"
            accessibilityLabel="Contact 24/7 Support"
          >
            <Headphones size={16} color={colors.accentCyan} />
            <Text style={styles.supportBtnText}>Contact Support</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    justifyContent: 'space-between',
  },
  content: {
    alignItems: 'center',
    marginTop: spacing.huge,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.accentGoldLight,
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    shadowColor: colors.accentGold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    ...typography.title1,
    color: colors.foreground,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xl,
  },
  timerCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorderElevated,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  timerLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xxs,
  },
  timerValue: {
    ...typography.display,
    ...typography.tnum,
    color: colors.accentGold,
    fontWeight: '800',
  },
  footer: {
    gap: spacing.sm,
  },
  primaryBtn: {
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.cardBorderElevated,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  primaryBtnText: {
    ...typography.headline,
    color: colors.foreground,
    fontWeight: '700',
  },
  supportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  supportBtnText: {
    ...typography.subhead,
    color: colors.accentCyan,
    fontWeight: '600',
  },
});
