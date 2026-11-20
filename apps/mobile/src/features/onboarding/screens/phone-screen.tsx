import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { ArrowLeft, Lock } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { StepBadge } from '../components/step-badge';
import { PhoneInput } from '../components/phone-input';
import { ConsentCheckbox } from '../components/consent-checkbox';

export function PhoneScreen() {
  const router = useRouter();

  const [rawPhone, setRawPhone] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [nadraAccepted, setNadraAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validation: Pakistani mobile numbers are 10 digits starting with 3 (e.g. 3001234567)
  const isPhoneValid = /^3\d{9}$/.test(rawPhone);
  const canSubmit = isPhoneValid && termsAccepted && nadraAccepted && !isSubmitting;

  const handlePhoneChange = (raw: string) => {
    setRawPhone(raw);
    if (error) setError(null);
  };

  const handleSendCode = () => {
    if (!isPhoneValid) {
      setError('Please enter a valid Pakistani mobile number starting with 3.');
      return;
    }
    if (!termsAccepted || !nadraAccepted) {
      setError('Please accept both consent items to continue.');
      return;
    }

    setIsSubmitting(true);
    // Simulate brief request dispatch
    setTimeout(() => {
      setIsSubmitting(false);
      router.push({
        pathname: '/(onboarding)/otp' as any,
        params: { phone: rawPhone },
      });
    }, 600);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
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

            <StepBadge step={1} totalSteps={5} label="Enter Mobile" />
          </View>

          {/* Heading */}
          <View style={styles.headingSection}>
            <Text style={styles.title}>What's your mobile number?</Text>
            <Text style={styles.subtitle}>
              We will send a 6-digit SMS verification code to verify and register
              this device.
            </Text>
          </View>

          {/* Phone Input Box */}
          <PhoneInput
            value={rawPhone}
            onChangePhone={handlePhoneChange}
            error={error}
          />

          {/* Device Binding Security Notice (DI-05) */}
          <View style={styles.securityNoticeCard}>
            <View style={styles.securityIconBox}>
              <Lock size={14} color={colors.accentCyan} />
            </View>
            <Text style={styles.securityText}>
              <Text style={styles.securityBold}>Device Security: </Text>
              We'll register this phone as your secure device. Your account will
              only work on this phone.
            </Text>
          </View>

          {/* Separate, Unbundled Consents (DI-04) */}
          <View style={styles.consentsSection}>
            <ConsentCheckbox
              checked={termsAccepted}
              onToggle={setTermsAccepted}
              title="I agree to the"
              linkText="Terms of Service"
              linkUrl="https://example.com/terms"
              secondaryLinkText="Privacy Notice"
              secondaryLinkUrl="https://example.com/privacy"
            />

            <ConsentCheckbox
              checked={nadraAccepted}
              onToggle={setNadraAccepted}
              title="I authorise {PartnerBank} to verify my identity with NADRA and screen against sanctions lists"
            />
          </View>

          {/* Spacer */}
          <View style={styles.spacer} />

          {/* Primary Action Button */}
          <Pressable
            onPress={handleSendCode}
            disabled={!canSubmit}
            style={({ pressed }) => [
              styles.submitBtn,
              !canSubmit && styles.submitBtnDisabled,
              pressed && canSubmit && styles.submitBtnPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Accept terms and send verification code"
            accessibilityState={{ disabled: !canSubmit, busy: isSubmitting }}
          >
            {isSubmitting ? (
              <ActivityIndicator color={colors.btnPrimaryText} size="small" />
            ) : (
              <Text
                style={[
                  styles.submitBtnText,
                  !canSubmit && styles.submitBtnTextDisabled,
                ]}
              >
                ACCEPT & SEND VERIFICATION CODE →
              </Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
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
  securityNoticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: 'rgba(20, 32, 54, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  securityIconBox: {
    marginTop: 1,
  },
  securityText: {
    flex: 1,
    ...typography.footnote,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  securityBold: {
    color: colors.foreground,
    fontWeight: '700',
  },
  consentsSection: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  spacer: {
    flex: 1,
    minHeight: spacing.xl,
  },
  submitBtn: {
    backgroundColor: colors.accentCyan,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accentCyan,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  submitBtnDisabled: {
    backgroundColor: colors.btnDisabledBg,
    shadowOpacity: 0,
    elevation: 0,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  submitBtnPressed: {
    opacity: 0.88,
  },
  submitBtnText: {
    ...typography.headline,
    color: colors.btnPrimaryText,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  submitBtnTextDisabled: {
    color: colors.btnDisabledText,
  },
});
