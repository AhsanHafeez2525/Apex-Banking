import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { colors, radius, spacing, typography } from '@/theme';
import { useKeyboard } from '@/hooks';
import { StepBadge } from '../components/step-badge';
import { OtpInput } from '../components/otp-input';
import { CountdownText } from '../components/countdown-text';
import { maskPhoneNumber, useOtpFlow } from '../hooks/use-otp-flow';

export function OtpScreen() {
  const router = useRouter();
  const { dismiss } = useKeyboard();
  const params = useLocalSearchParams<{ phone?: string; challengeId?: string; debugCode?: string }>();
  const phone = params.phone || '3001234567';

  const {
    state,
    session,
    otpCode,
    debugCode,
    errorMessage,
    setOtpCode,
    requestOtp,
    resendOtp,
    verifyOtp,
  } = useOtpFlow(phone, params.challengeId, params.debugCode);

  useEffect(() => {
    // If challengeId wasn't passed from previous screen, request initial OTP
    if (!params.challengeId) {
      requestOtp(phone);
    }
  }, [phone, params.challengeId]);

  useEffect(() => {
    if (state === 'locked') {
      router.replace('/(onboarding)/otp-locked' as any);
    }
  }, [state, router]);

  const handleComplete = async (code: string) => {
    const result = await verifyOtp(code);
    if (result.success) {
      console.log('✅ [Onboarding OTP Verified] Next step:', result.next);
      if (result.next === 'login') {
        router.replace('/(auth)/login' as any);
      } else {
        // Navigates forward to Step 3 of 5 (Scan Smart CNIC)
        router.replace({
          pathname: '/(onboarding)/scan-cnic',
          params: { phone },
        } as any);
      }
    }
  };

  const handleResend = async () => {
    if (session.resendCooldownSeconds > 0) return;
    await resendOtp();
  };

  const handleChangeNumber = () => {
    router.back();
  };

  return (
    <Pressable style={styles.safeArea} onPress={dismiss} accessible={false}>
      <StatusBar style="light" />

      <SafeAreaView style={styles.safeAreaInner}>
        <KeyboardAwareScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          bottomOffset={20}
        >
          {/* Top Bar Navigation */}
          <View style={styles.navBar}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={8}
            >
              <ArrowLeft size={18} color={colors.textPrimary} />
            </Pressable>

            <StepBadge step={2} totalSteps={5} label="Verify Mobile" />
          </View>

          {/* Heading */}
          <View style={styles.headingSection}>
            <Text style={styles.title}>Verify Your Mobile</Text>
            <Text style={styles.subtitle}>
              Enter 6-digit code sent to{' '}
              <Text style={styles.phoneHighlight}>
                {maskPhoneNumber(phone)}
              </Text>{' '}
              ·{' '}
              <Text
                style={styles.changeLink}
                onPress={handleChangeNumber}
                accessibilityRole="button"
              >
                Change
              </Text>
            </Text>
          </View>

          {/* Dev Mode OTP Indicator Banner */}
          {(debugCode || params.debugCode) && (
            <View style={styles.debugBanner}>
              <Text style={styles.debugBannerText}>
                🧪 Dev OTP Code:{' '}
                <Text style={styles.debugCodeText}>{debugCode || params.debugCode}</Text>
              </Text>
            </View>
          )}

          {/* 6-Digit OTP Cells */}
          <OtpInput
            value={otpCode}
            onChangeCode={setOtpCode}
            onComplete={handleComplete}
            error={errorMessage}
            disabled={state === 'verifying'}
          />

          {/* Timer & Attempts Left */}
          <View style={styles.metaRow}>
            <CountdownText
              secondsRemaining={session.expiresInSeconds}
              prefix="Expires in"
              warningThresholdSeconds={30}
            />

            <Text style={styles.attemptsText}>
              {session.attemptsRemaining}{' '}
              {session.attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining
            </Text>
          </View>

          {/* Resend Action */}
          <View style={styles.resendContainer}>
            {session.resendCooldownSeconds > 0 ? (
              <Text style={styles.resendCooldownText}>
                Resend code in {session.resendCooldownSeconds}s
              </Text>
            ) : (
              <Pressable
                onPress={handleResend}
                style={styles.resendBtn}
                accessibilityRole="button"
                accessibilityLabel="Resend verification code"
              >
                <RefreshCw size={13} color={colors.accentCyan} />
                <Text style={styles.resendBtnText}>Resend code</Text>
              </Pressable>
            )}
          </View>

          {/* Autofill & Security Policy Card (DI-02, DI-05) */}
          <View style={styles.securityCard}>
            <View style={styles.securityHeader}>
              <CheckCircle2 size={14} color={colors.success} />
              <Text style={styles.autofillText}>
                iOS oneTimeCode & Android SMS Retriever autofill enabled
              </Text>
            </View>

            <Text style={styles.policyText}>
              <Text style={styles.policyBold}>Security Rule: </Text>
              15-min lockout after 3 consecutive failed attempts (ONB-1). Device
              registered securely.
            </Text>
          </View>

          {/* Spacer & Verifying Indicator */}
          <View style={styles.spacer}>
            {state === 'verifying' && (
              <View style={styles.verifyingIndicator}>
                <ActivityIndicator size="small" color={colors.accentCyan} />
                <Text style={styles.verifyingText}>Verifying code...</Text>
              </View>
            )}
          </View>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safeAreaInner: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingSection: {
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.title1,
    color: colors.foreground,
  },
  subtitle: {
    ...typography.subhead,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    lineHeight: 18,
  },
  phoneHighlight: {
    ...typography.tnum,
    color: colors.foreground,
    fontWeight: '700',
  },
  changeLink: {
    color: colors.accentGold,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.xxs,
  },
  attemptsText: {
    ...typography.footnote,
    color: colors.accentGold,
    fontWeight: '700',
  },
  resendContainer: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  resendCooldownText: {
    ...typography.subhead,
    color: colors.textTertiary,
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  resendBtnText: {
    ...typography.subhead,
    color: colors.accentCyan,
    fontWeight: '700',
  },
  securityCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  securityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  autofillText: {
    ...typography.footnote,
    color: colors.success,
    fontWeight: '600',
  },
  policyText: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 15,
  },
  policyBold: {
    color: colors.foreground,
    fontWeight: '700',
  },
  spacer: {
    flex: 1,
    minHeight: spacing.xxl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifyingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.cardElevated,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.cardBorderElevated,
  },
  verifyingText: {
    ...typography.subhead,
    color: colors.accentCyan,
    fontWeight: '600',
  },
  debugBanner: {
    backgroundColor: '#0F2942',
    borderColor: '#0284C7',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  debugBannerText: {
    ...typography.caption,
    color: '#38BDF8',
    fontWeight: '500',
  },
  debugCodeText: {
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
});
