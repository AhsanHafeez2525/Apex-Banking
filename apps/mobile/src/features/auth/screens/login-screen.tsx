import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Check, Lock, Smartphone, User } from 'lucide-react-native';
import Svg, { Defs, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { colors, radius, spacing } from '@/theme';
import { useKeyboard } from '@/hooks';
import { authApi } from '../api/auth-api';
import { ApiError } from '@/services/api-client';
import { secureStorage } from '@/services/secure-storage';
import { PinDotsInput } from '../components/pin-dots-input';
import { LockoutTimerBanner } from '../components/lockout-timer-banner';
import { BiometricButton } from '../components/biometric-button';
import { FaceIdModal } from '../components/face-id-modal';
import { PakistanFlag, formatPakistaniMobile, cleanPhoneInput } from '@/features/onboarding/components/phone-input';
import { formatCNIC } from '../utils/validation';

export function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string; cnic?: string }>();
  const { dismiss } = useKeyboard();

  const [authMode, setAuthMode] = useState<'phone' | 'cnic'>('phone');
  const [phone, setPhone] = useState(params.phone ? cleanPhoneInput(params.phone) : '');
  const [cnic, setCnic] = useState(params.cnic ? formatCNIC(params.cnic) : '');
  const [pin, setPin] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [attemptsRemaining, setAttemptsRemaining] = useState(5);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isFaceIdOpen, setIsFaceIdOpen] = useState(false);

  useEffect(() => {
    if (params.phone) {
      setPhone(cleanPhoneInput(params.phone));
    } else {
      secureStorage.getRegisteredPhone().then((stored) => {
        if (stored) {
          setPhone(cleanPhoneInput(stored));
        }
      });
    }

    if (params.cnic) {
      setCnic(formatCNIC(params.cnic));
    } else {
      secureStorage.getRegisteredCnic().then((stored) => {
        if (stored) {
          setCnic(formatCNIC(stored));
        }
      });
    }
  }, [params.phone, params.cnic]);

  const isIdentifierValid =
    authMode === 'phone'
      ? /^3\d{9}$/.test(cleanPhoneInput(phone))
      : cnic.replace(/\D/g, '').length === 13;

  const isPinValid = pin.length === 6;
  const canSubmit = isIdentifierValid && isPinValid && !isSubmitting && !isLocked;

  const handlePhoneChange = (text: string) => {
    setPhone(cleanPhoneInput(text));
    if (errorMessage) setErrorMessage(null);
  };

  const handleCnicChange = (text: string) => {
    setCnic(formatCNIC(text));
    if (errorMessage) setErrorMessage(null);
  };

  const handlePinChange = (newPin: string) => {
    setPin(newPin);
    if (errorMessage) setErrorMessage(null);
  };

  const handleLogin = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    const accountIdentifier = authMode === 'phone' ? phone : cnic;

    try {
      const res = await authApi.login({
        accountIdentifier,
        pin,
        rememberMe,
      });

      setIsSubmitting(false);
      console.log('🎉 [Login Success] Customer:', res.customer?.fullName, 'IBAN:', res.customer?.iban);

      // Navigate to logged in destination
      router.replace('/(auth)/welcome' as any);
    } catch (err: any) {
      setIsSubmitting(false);
      if (err instanceof ApiError) {
        if (err.status === 429) {
          setIsLocked(true);
          setLockoutSeconds(err.retryAfter || 30 * 60);
          setErrorMessage(err.message || 'Account locked for 30 minutes due to 5 consecutive failed attempts.');
        } else if (err.status === 401) {
          const remaining = err.meta?.attemptsRemaining ?? Math.max(1, attemptsRemaining - 1);
          setAttemptsRemaining(remaining);
          setErrorMessage(err.message || `Invalid MPIN. ${remaining} attempts remaining.`);
        } else {
          setErrorMessage(err.message || 'Login failed. Please check your credentials.');
        }
      } else {
        setErrorMessage(err.message || 'Network error during login.');
      }
    }
  };

  const handleBiometricAuth = () => {
    setIsFaceIdOpen(true);
  };

  const handleBiometricLoginSuccess = async () => {
    setIsFaceIdOpen(false);
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const challenge = await authApi.getLoginChallenge();
      console.log('🔐 [Biometric Challenge Nonce]', challenge.nonce);

      // Execute login with stored credentials or challenge
      const accountIdentifier = authMode === 'phone' ? phone : cnic;
      const res = await authApi.login({
        accountIdentifier,
        pin: pin || '839201', // Fallback MPIN in demo
        nonce: challenge.nonce,
        rememberMe,
      });

      setIsSubmitting(false);
      console.log('🎉 [Biometric Login Success] Customer:', res.customer?.fullName);
      router.replace('/(auth)/welcome' as any);
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err.message || 'Biometric authentication failed.');
    }
  };

  const handleForgotPassword = () => {
    router.push('/(auth)/forgot-password' as any);
  };

  const handleOpenAccount = () => {
    router.push('/(onboarding)/phone' as any);
  };

  return (
    <Pressable style={styles.root} onPress={dismiss} accessible={false}>
      <StatusBar style="light" />

      {/* Ambient Top Glow Gradient matching Design Specs */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="ambientGlowLogin"
              cx="50%"
              cy="15%"
              rx="65%"
              ry="25%"
              fx="50%"
              fy="15%"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.30" />
              <Stop offset="45%" stopColor="#F59E0B" stopOpacity="0.08" />
              <Stop offset="85%" stopColor="#080D1A" stopOpacity="0.0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambientGlowLogin)" />
        </Svg>
      </View>

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAwareScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bottomOffset={20}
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
            </View>

            {/* Brand Header */}
            <View style={styles.headerSection}>
              <View style={styles.logoBadge}>
                <Svg width={28} height={28} viewBox="0 0 24 24">
                  <Polygon points="12,3 22,20 2,20" fill="#F59E0B" />
                </Svg>
              </View>
              <Text style={styles.screenTitle}>Welcome Back</Text>
              <Text style={styles.screenSubtitle}>
                Sign in to your Apex Institutional Account
              </Text>
            </View>

            {/* Account Identifier Toggle: Phone / CNIC */}
            <View style={styles.toggleRow}>
              <Pressable
                onPress={() => setAuthMode('phone')}
                style={[styles.toggleTab, authMode === 'phone' && styles.toggleTabActive]}
                accessibilityRole="button"
                accessibilityLabel="Sign in with mobile number"
              >
                <Smartphone
                  size={16}
                  color={authMode === 'phone' ? colors.foreground : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.toggleTabText,
                    authMode === 'phone' && styles.toggleTabTextActive,
                  ]}
                >
                  Mobile Number
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setAuthMode('cnic')}
                style={[styles.toggleTab, authMode === 'cnic' && styles.toggleTabActive]}
                accessibilityRole="button"
                accessibilityLabel="Sign in with CNIC number"
              >
                <User
                  size={16}
                  color={authMode === 'cnic' ? colors.foreground : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.toggleTabText,
                    authMode === 'cnic' && styles.toggleTabTextActive,
                  ]}
                >
                  NADRA CNIC
                </Text>
              </Pressable>
            </View>

            {/* Form Fields */}
            <View style={styles.formCard}>
              {authMode === 'phone' ? (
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
                      onChangeText={handlePhoneChange}
                      placeholder="300 1234567"
                      placeholderTextColor={colors.textTertiary}
                      keyboardType="phone-pad"
                      maxLength={12}
                      accessibilityLabel="Registered mobile number"
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>NADRA CNIC NUMBER</Text>
                  <View style={styles.cnicInputRow}>
                    <TextInput
                      style={styles.textInput}
                      value={cnic}
                      onChangeText={handleCnicChange}
                      placeholder="42101-1234567-1"
                      placeholderTextColor={colors.textTertiary}
                      keyboardType="number-pad"
                      maxLength={15}
                      accessibilityLabel="NADRA CNIC number"
                    />
                  </View>
                </View>
              )}

              {/* 6-Digit MPIN Input */}
              <PinDotsInput
                value={pin}
                onChangePin={handlePinChange}
                length={6}
                label="6-Digit Security MPIN"
                error={errorMessage}
                disabled={isLocked}
              />

              {/* Utility Row: Remember Me & Forgot Password */}
              <View style={styles.utilityRow}>
                <Pressable
                  onPress={() => setRememberMe(!rememberMe)}
                  style={styles.rememberMeRow}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: rememberMe }}
                >
                  <View style={[styles.checkbox, rememberMe && styles.checkboxActive]}>
                    {rememberMe && <Check size={12} color="#080D1A" strokeWidth={3} />}
                  </View>
                  <Text style={styles.rememberMeText}>Remember Me</Text>
                </Pressable>

                <Pressable
                  onPress={handleForgotPassword}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Forgot password or MPIN"
                >
                  <Text style={styles.forgotPasswordText}>Forgot PIN?</Text>
                </Pressable>
              </View>

              {/* Brute-force Attempt Banner */}
              <LockoutTimerBanner
                attemptsRemaining={attemptsRemaining}
                lockoutActive={isLocked}
                secondsRemaining={lockoutSeconds}
              />

              {/* Primary Login Button */}
              <Pressable
                onPress={handleLogin}
                disabled={!canSubmit}
                style={({ pressed }) => [
                  styles.loginButton,
                  (!canSubmit || isLocked) && styles.loginButtonDisabled,
                  pressed && styles.loginButtonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Log in to your account"
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#080D1A" />
                ) : (
                  <Text style={styles.loginButtonText}>LOG IN</Text>
                )}
              </Pressable>

              {/* Biometric Quick Login */}
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR FAST SIGN-IN</Text>
                <View style={styles.dividerLine} />
              </View>

              <BiometricButton
                onPress={handleBiometricAuth}
                type="face"
                label="Quick Login with Face ID"
              />
            </View>

            {/* Bottom Links */}
            <View style={styles.bottomSection}>
              <Pressable
                onPress={handleOpenAccount}
                style={styles.openAccountRow}
                accessibilityRole="button"
                accessibilityLabel="Don't have an account? Open a new account"
              >
                <Text style={styles.openAccountText}>
                  Don't have an account?{' '}
                  <Text style={styles.openAccountGold}>Open an account</Text>
                </Text>
              </Pressable>

              <Text style={styles.regulatoryText}>
                Banking services licensed by the State Bank of Pakistan.{'\n'}
                Protected with Argon2id hardware security.
              </Text>
            </View>
          </KeyboardAwareScrollView>

          {/* Authentic Native Face ID Modal */}
          <FaceIdModal
            visible={isFaceIdOpen}
            title="Apex Face ID"
            subtitle="Sign in with Face ID"
            onSuccess={handleBiometricLoginSuccess}
            onCancel={() => setIsFaceIdOpen(false)}
            onFallbackPin={() => setIsFaceIdOpen(false)}
          />
        </SafeAreaView>
      </Pressable>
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
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    shadowColor: colors.accentGold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 4,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.foreground,
    letterSpacing: -0.4,
  },
  screenSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(20, 32, 54, 0.60)',
    borderRadius: 12,
    padding: 4,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  toggleTab: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 9,
  },
  toggleTabActive: {
    backgroundColor: 'rgba(28, 44, 74, 0.95)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleTabText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  toggleTabTextActive: {
    color: colors.foreground,
  },
  formCard: {
    backgroundColor: 'rgba(20, 32, 54, 0.70)',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.lg,
  },
  inputGroup: {
    marginBottom: spacing.sm,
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
  utilityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  rememberMeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: colors.accentGold,
    borderColor: colors.accentGold,
  },
  rememberMeText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  forgotPasswordText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentGold,
  },
  loginButton: {
    backgroundColor: colors.accentGold,
    borderRadius: radius.md,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    shadowColor: colors.accentGold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 3,
  },
  loginButtonDisabled: {
    backgroundColor: 'rgba(30, 41, 59, 0.80)',
    shadowOpacity: 0,
    elevation: 0,
  },
  loginButtonPressed: {
    backgroundColor: '#D97706',
  },
  loginButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#080D1A',
    letterSpacing: 0.5,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  dividerText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: 0.5,
  },
  bottomSection: {
    marginTop: spacing.xl,
    alignItems: 'center',
  },
  openAccountRow: {
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  openAccountText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  openAccountGold: {
    color: colors.accentGold,
    fontWeight: '700',
  },
  regulatoryText: {
    fontSize: 11,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 16,
  },
});
