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
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, radius, spacing } from '@/theme';
import { authApi } from '../api/auth-api';
import { ApiError } from '@/services/api-client';
import { PinDotsInput } from '../components/pin-dots-input';
import { PasswordRulesChecklist } from '../components/password-rules-checklist';
import { PakistanFlag, formatPakistaniMobile, cleanPhoneInput } from '@/features/onboarding/components/phone-input';
import { OtpInput } from '@/features/onboarding/components/otp-input';
import { CountdownText } from '@/features/onboarding/components/countdown-text';
import { formatCNIC, validatePin } from '../utils/validation';
import { ForgotPasswordStep } from '../types';

export function ForgotPasswordScreen() {
  const router = useRouter();

  const [step, setStep] = useState<ForgotPasswordStep>('identity');
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [phone, setPhone] = useState('3001234567');
  const [cnic, setCnic] = useState('42101-1234567-1');
  const [otp, setOtp] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [secondsRemaining, setSecondsRemaining] = useState(60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Validation
  const isPhoneValid = /^3\d{9}$/.test(cleanPhoneInput(phone));
  const isCnicValid = cnic.replace(/\D/g, '').length === 13;
  const isOtpValid = otp.length === 6;
  const pinValidation = validatePin(newPin, confirmPin);

  const handleIdentitySubmit = async () => {
    if (!isPhoneValid || !isCnicValid) {
      setErrorMessage('Please enter a valid 10-digit mobile number and 13-digit CNIC.');
      return;
    }
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await authApi.forgotPinRequest({ phone, cnic });
      setIsSubmitting(false);
      setChallengeId(res.challengeId);
      if (res.debugCode) {
        console.log('🔑 [Dev Hint] Forgot PIN OTP Code:', res.debugCode);
      }
      setStep('otp');
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err.message || 'Verification request failed. Please check your details.');
    }
  };

  const handleOtpSubmit = () => {
    if (!isOtpValid) {
      setErrorMessage('Please enter the complete 6-digit OTP code.');
      return;
    }
    setErrorMessage(null);
    setStep('new-pin');
  };

  const handleResetPinSubmit = async () => {
    if (!pinValidation.isValid) {
      setErrorMessage('Please fulfill all security rules before submitting.');
      return;
    }
    if (!challengeId) {
      setErrorMessage('No active reset session found. Please restart the process.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await authApi.resetPin({
        challengeId,
        phone,
        otp,
        newPin,
        confirmPin,
      });
      setIsSubmitting(false);
      setStep('success');
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err.message || 'Failed to reset PIN. Invalid or expired OTP.');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Top Ambient Glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="ambientGlowForgot"
              cx="50%"
              cy="15%"
              rx="65%"
              ry="25%"
              fx="50%"
              fy="15%"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor="#38BDF8" stopOpacity="0.25" />
              <Stop offset="45%" stopColor="#38BDF8" stopOpacity="0.06" />
              <Stop offset="85%" stopColor="#080D1A" stopOpacity="0.0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambientGlowForgot)" />
        </Svg>
      </View>

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.keyboardAvoid}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Top Navigation Bar */}
            <View style={styles.navBar}>
              <Pressable
                onPress={() => {
                  if (step === 'otp') setStep('identity');
                  else if (step === 'new-pin') setStep('otp');
                  else router.back();
                }}
                style={styles.backButton}
                accessibilityRole="button"
                accessibilityLabel="Go back"
              >
                <ArrowLeft size={20} color={colors.textSecondary} />
              </Pressable>
              <View style={styles.stepIndicator}>
                <Text style={styles.stepIndicatorText}>
                  {step === 'identity'
                    ? 'STEP 1 OF 3 · IDENTITY'
                    : step === 'otp'
                    ? 'STEP 2 OF 3 · OTP'
                    : step === 'new-pin'
                    ? 'STEP 3 OF 3 · NEW PIN'
                    : 'RESET COMPLETED'}
                </Text>
              </View>
            </View>

            {/* Step 1: Identity Verification */}
            {step === 'identity' && (
              <View>
                <View style={styles.headerSection}>
                  <View style={[styles.iconCircle, styles.iconCircleCyan]}>
                    <KeyRound size={26} color={colors.accentCyan} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.screenTitle}>Forgot Security MPIN?</Text>
                  <Text style={styles.screenSubtitle}>
                    Confirm your registered phone and NADRA CNIC to safely reset your login credentials.
                  </Text>
                </View>

                <View style={styles.formCard}>
                  {/* Phone Input */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.fieldLabel}>REGISTERED MOBILE NUMBER</Text>
                    <View style={styles.phoneInputRow}>
                      <View style={styles.countryCodeBox}>
                        <PakistanFlag width={20} height={14} />
                        <Text style={styles.countryCodeText}>+92</Text>
                      </View>
                      <TextInput
                        style={styles.textInput}
                        value={formatPakistaniMobile(phone)}
                        onChangeText={(t) => {
                          setPhone(cleanPhoneInput(t));
                          if (errorMessage) setErrorMessage(null);
                        }}
                        placeholder="300 1234567"
                        placeholderTextColor={colors.textTertiary}
                        keyboardType="phone-pad"
                        maxLength={12}
                        accessibilityLabel="Registered mobile number"
                      />
                    </View>
                  </View>

                  {/* CNIC Input */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.fieldLabel}>13-DIGIT NADRA CNIC</Text>
                    <View style={styles.cnicInputRow}>
                      <TextInput
                        style={styles.textInput}
                        value={cnic}
                        onChangeText={(t) => {
                          setCnic(formatCNIC(t));
                          if (errorMessage) setErrorMessage(null);
                        }}
                        placeholder="42101-1234567-1"
                        placeholderTextColor={colors.textTertiary}
                        keyboardType="number-pad"
                        maxLength={15}
                        accessibilityLabel="13 digit CNIC number"
                      />
                    </View>
                  </View>

                  <View style={styles.infoNotice}>
                    <ShieldCheck size={16} color={colors.accentCyan} />
                    <Text style={styles.infoNoticeText}>
                      We will verify your details against partner bank records and send an OTP to your phone.
                    </Text>
                  </View>

                  {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

                  <Pressable
                    onPress={handleIdentitySubmit}
                    disabled={!isPhoneValid || !isCnicValid || isSubmitting}
                    style={({ pressed }) => [
                      styles.actionButton,
                      (!isPhoneValid || !isCnicValid || isSubmitting) && styles.actionButtonDisabled,
                      pressed && styles.actionButtonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Send OTP verification"
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#080D1A" />
                    ) : (
                      <Text style={styles.actionButtonText}>CONTINUE TO VERIFY</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            )}

            {/* Step 2: OTP Verification */}
            {step === 'otp' && (
              <View>
                <View style={styles.headerSection}>
                  <View style={[styles.iconCircle, styles.iconCircleAmber]}>
                    <ShieldCheck size={26} color={colors.accentGold} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.screenTitle}>Verify SMS Passcode</Text>
                  <Text style={styles.screenSubtitle}>
                    Enter the 6-digit verification code sent to +92 {phone.slice(0, 3)} ••••
                    {phone.slice(-3)}
                  </Text>
                </View>

                <View style={styles.formCard}>
                  <Text style={styles.fieldLabel}>6-DIGIT ONE-TIME PASSCODE</Text>
                  <OtpInput
                    length={6}
                    value={otp}
                    onChangeCode={(code) => {
                      setOtp(code);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    onComplete={() => {}}
                    error={errorMessage}
                  />

                  <View style={styles.resendRow}>
                    <Text style={styles.resendNotice}>Didn't receive code? </Text>
                    <CountdownText secondsRemaining={secondsRemaining} />
                  </View>

                  <Pressable
                    onPress={handleOtpSubmit}
                    disabled={!isOtpValid || isSubmitting}
                    style={({ pressed }) => [
                      styles.actionButton,
                      (!isOtpValid || isSubmitting) && styles.actionButtonDisabled,
                      pressed && styles.actionButtonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Verify OTP code"
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#080D1A" />
                    ) : (
                      <Text style={styles.actionButtonText}>CONFIRM OTP</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            )}

            {/* Step 3: Set New 6-Digit MPIN */}
            {step === 'new-pin' && (
              <View>
                <View style={styles.headerSection}>
                  <View style={[styles.iconCircle, styles.iconCircleGold]}>
                    <KeyRound size={26} color={colors.accentGold} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.screenTitle}>Set New 6-Digit MPIN</Text>
                  <Text style={styles.screenSubtitle}>
                    Create a new secure MPIN to log in and authorize transfers.
                  </Text>
                </View>

                <View style={styles.formCard}>
                  <PinDotsInput
                    value={newPin}
                    onChangePin={(p) => {
                      setNewPin(p);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    label="CREATE NEW 6-DIGIT MPIN"
                  />

                  <PinDotsInput
                    value={confirmPin}
                    onChangePin={(p) => {
                      setConfirmPin(p);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    label="CONFIRM NEW 6-DIGIT MPIN"
                  />

                  <PasswordRulesChecklist
                    validation={pinValidation}
                    showConfirmCheck={true}
                  />

                  {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

                  <Pressable
                    onPress={handleResetPinSubmit}
                    disabled={!pinValidation.isValid || isSubmitting}
                    style={({ pressed }) => [
                      styles.actionButton,
                      (!pinValidation.isValid || isSubmitting) && styles.actionButtonDisabled,
                      pressed && styles.actionButtonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Save and activate new MPIN"
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#080D1A" />
                    ) : (
                      <Text style={styles.actionButtonText}>RESET & ACTIVATE MPIN</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            )}

            {/* Step 4: Success Screen */}
            {step === 'success' && (
              <View style={styles.successContainer}>
                <View style={styles.successIconBox}>
                  <CheckCircle2 size={44} color={colors.success} strokeWidth={2.4} />
                </View>
                <Text style={styles.successTitle}>Security MPIN Updated</Text>
                <Text style={styles.successSubtitle}>
                  Your login and transaction PIN has been successfully updated. Argon2id hashes have been synchronized with your bound device.
                </Text>

                <View style={styles.securityAuditBox}>
                  <ShieldCheck size={18} color={colors.accentGold} />
                  <View style={styles.auditTextCol}>
                    <Text style={styles.auditTitle}>Audit Alert Dispatched (NOT-3)</Text>
                    <Text style={styles.auditDesc}>
                      Confirmation SMS and push notifications have been sent to your registered phone.
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => router.replace('/(auth)/login' as any)}
                  style={({ pressed }) => [
                    styles.actionButton,
                    pressed && styles.actionButtonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Return to login screen"
                >
                  <Text style={styles.actionButtonText}>RETURN TO LOGIN</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#080D1A',
  },
  safeArea: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIndicator: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  stepIndicatorText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accentCyan,
    letterSpacing: 0.5,
  },
  headerSection: {
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  iconCircleCyan: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  iconCircleAmber: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  iconCircleGold: {
    backgroundColor: 'rgba(245, 158, 11, 0.20)',
    borderWidth: 1.5,
    borderColor: colors.accentGold,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.foreground,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  screenSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
  },
  formCard: {
    backgroundColor: 'rgba(20, 32, 54, 0.70)',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.lg,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardInput,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  countryCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRightWidth: 1,
    borderRightColor: colors.cardBorder,
  },
  countryCodeText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  cnicInputRow: {
    backgroundColor: colors.cardInput,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    paddingHorizontal: 14,
  },
  textInput: {
    flex: 1,
    height: 48,
    fontSize: 15,
    fontWeight: '600',
    color: colors.foreground,
    paddingHorizontal: 12,
    fontVariant: ['tabular-nums'],
  },
  infoNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.20)',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginVertical: spacing.xs,
  },
  infoNoticeText: {
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  resendNotice: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  actionButton: {
    backgroundColor: colors.accentGold,
    borderRadius: radius.md,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    shadowColor: colors.accentGold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 3,
  },
  actionButtonDisabled: {
    backgroundColor: 'rgba(30, 41, 59, 0.80)',
    shadowOpacity: 0,
    elevation: 0,
  },
  actionButtonPressed: {
    backgroundColor: '#D97706',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#080D1A',
    letterSpacing: 0.5,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginVertical: spacing.xs,
    fontWeight: '500',
  },
  successContainer: {
    alignItems: 'center',
    paddingTop: spacing.xl,
  },
  successIconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 2,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.foreground,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  securityAuditBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(20, 32, 54, 0.85)',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    marginVertical: spacing.lg,
    width: '100%',
  },
  auditTextCol: {
    flex: 1,
  },
  auditTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.foreground,
  },
  auditDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
});
