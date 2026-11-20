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
import { ArrowLeft, CheckCircle2, Lock, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, radius, spacing } from '@/theme';
import { authApi } from '../api/auth-api';
import { secureStorage } from '@/services/secure-storage';
import { ApiError } from '@/services/api-client';
import { PinDotsInput } from '../components/pin-dots-input';
import { PasswordRulesChecklist } from '../components/password-rules-checklist';
import { LockoutTimerBanner } from '../components/lockout-timer-banner';
import { validatePin } from '../utils/validation';

export function ChangePasswordScreen() {
  const router = useRouter();

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [attemptsRemaining, setAttemptsRemaining] = useState(5);
  const [isLocked, setIsLocked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isCurrentPinValid = currentPin.length === 6;
  const pinValidation = validatePin(newPin, confirmPin, currentPin);

  const canSubmit =
    isCurrentPinValid &&
    pinValidation.isValid &&
    !isSubmitting &&
    !isLocked;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const user = await secureStorage.getUserProfile();
      const accountIdentifier = user?.phone || user?.cnic || '+923001234567';

      await authApi.changePin({
        accountIdentifier,
        currentPin,
        newPin,
        confirmPin,
      });

      setIsSubmitting(false);
      setIsSuccess(true);
    } catch (err: any) {
      setIsSubmitting(false);
      if (err instanceof ApiError) {
        if (err.status === 429) {
          setIsLocked(true);
          setErrorMessage(err.message || 'Account locked for 30 minutes due to repeated wrong PIN entries.');
        } else if (err.status === 401) {
          const remaining = Math.max(1, attemptsRemaining - 1);
          setAttemptsRemaining(remaining);
          setErrorMessage(err.message || `Current PIN is incorrect. ${remaining} attempts remaining.`);
        } else {
          setErrorMessage(err.message || 'Failed to change PIN. Please check your current PIN.');
        }
      } else {
        setErrorMessage(err.message || 'Network error while updating PIN.');
      }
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
              id="ambientGlowChange"
              cx="50%"
              cy="15%"
              rx="65%"
              ry="25%"
              fx="50%"
              fy="15%"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.25" />
              <Stop offset="45%" stopColor="#F59E0B" stopOpacity="0.06" />
              <Stop offset="85%" stopColor="#080D1A" stopOpacity="0.0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambientGlowChange)" />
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
            {/* Top Navigation */}
            <View style={styles.navBar}>
              <Pressable
                onPress={() => router.back()}
                style={styles.backButton}
                accessibilityRole="button"
                accessibilityLabel="Go back"
              >
                <ArrowLeft size={20} color={colors.textSecondary} />
              </Pressable>
              <View style={styles.securityTag}>
                <ShieldCheck size={14} color={colors.accentGold} />
                <Text style={styles.securityTagText}>HSM ENCLAVE</Text>
              </View>
            </View>

            {!isSuccess ? (
              <View>
                {/* Header */}
                <View style={styles.headerSection}>
                  <View style={styles.iconCircle}>
                    <Lock size={26} color={colors.accentGold} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.screenTitle}>Change Security MPIN</Text>
                  <Text style={styles.screenSubtitle}>
                    Update your 6-digit credential for login & transaction authorization
                  </Text>
                </View>

                {/* Form Card */}
                <View style={styles.formCard}>
                  {/* Current PIN */}
                  <PinDotsInput
                    value={currentPin}
                    onChangePin={(p) => {
                      setCurrentPin(p);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    label="CURRENT 6-DIGIT MPIN"
                    disabled={isLocked}
                  />

                  <LockoutTimerBanner
                    attemptsRemaining={attemptsRemaining}
                    lockoutActive={isLocked}
                  />

                  <View style={styles.divider} />

                  {/* New PIN */}
                  <PinDotsInput
                    value={newPin}
                    onChangePin={(p) => {
                      setNewPin(p);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    label="NEW 6-DIGIT MPIN"
                    disabled={isLocked}
                  />

                  {/* Confirm New PIN */}
                  <PinDotsInput
                    value={confirmPin}
                    onChangePin={(p) => {
                      setConfirmPin(p);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    label="CONFIRM NEW 6-DIGIT MPIN"
                    disabled={isLocked}
                  />

                  {/* Security Rules Checklist */}
                  <PasswordRulesChecklist
                    validation={pinValidation}
                    showConfirmCheck={true}
                    showDifferentFromCurrentCheck={true}
                  />

                  {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

                  {/* Security Alert Disclosure Notice */}
                  <View style={styles.alertNotice}>
                    <ShieldAlert size={16} color={colors.warning} />
                    <Text style={styles.alertNoticeText}>
                      An immediate SMS and push notification will be sent to your registered device upon updating (NOT-3).
                    </Text>
                  </View>

                  {/* Submit Button */}
                  <Pressable
                    onPress={handleSubmit}
                    disabled={!canSubmit}
                    style={({ pressed }) => [
                      styles.actionButton,
                      !canSubmit && styles.actionButtonDisabled,
                      pressed && styles.actionButtonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Update Security MPIN"
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#080D1A" />
                    ) : (
                      <Text style={styles.actionButtonText}>UPDATE SECURITY MPIN</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : (
              /* Success View */
              <View style={styles.successContainer}>
                <View style={styles.successIconBox}>
                  <CheckCircle2 size={44} color={colors.success} strokeWidth={2.4} />
                </View>
                <Text style={styles.successTitle}>Security MPIN Changed</Text>
                <Text style={styles.successSubtitle}>
                  Your 6-digit MPIN has been updated and securely stored in hardware keystore. All active sessions have verified this credential.
                </Text>

                <View style={styles.securityAuditBox}>
                  <ShieldCheck size={18} color={colors.accentGold} />
                  <View style={styles.auditTextCol}>
                    <Text style={styles.auditTitle}>Instant Security Audit Alert Dispatched</Text>
                    <Text style={styles.auditDesc}>
                      Alerts sent via SMS and In-App Push. If this was not you, tap immediately to freeze your account.
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => router.back()}
                  style={({ pressed }) => [
                    styles.actionButton,
                    pressed && styles.actionButtonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Done and return"
                >
                  <Text style={styles.actionButtonText}>DONE</Text>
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
  securityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  securityTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accentGold,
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
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1.5,
    borderColor: colors.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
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
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: spacing.md,
  },
  alertNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginVertical: spacing.xs,
  },
  alertNoticeText: {
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 16,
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
