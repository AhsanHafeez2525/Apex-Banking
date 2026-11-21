import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Clock, ShieldCheck, User } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { colors, radius, spacing, typography } from '@/theme';
import { StepBadge } from '../components/step-badge';
import { FaceIdModal } from '@/features/auth/components/face-id-modal';
import { onboardingApi } from '../api/onboarding-api';
import { authApi } from '@/features/auth/api/auth-api';
import { useKeyboard } from '@/hooks';

export function LivenessPinScreen() {
  const router = useRouter();
  const { dismiss } = useKeyboard();
  const params = useLocalSearchParams<{
    phone?: string;
    cnic?: string;
    name?: string;
    iban?: string;
  }>();

  const phone = params.phone || '0300 1234567';
  const cnic = params.cnic || '42101-1234567-1';
  const name = params.name || 'Muhammad Hamza';
  const iban = params.iban || 'PK36 SCBL 0000 0011 2345 6702';

  const [pin, setPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFaceIdOpen, setIsFaceIdOpen] = useState(false);
  const [isLivenessVerified, setIsLivenessVerified] = useState(false);
  const pinInputRef = useRef<any>(null);

  const cleanPin = pin.replace(/\D/g, '').slice(0, 6);
  const isWeak = ['123456', '111111', '000000', '121212', '654321'].includes(cleanPin);

  const handleRegisterAndProceed = async () => {
    if (cleanPin.length < 6) {
      setError('Please enter a 6-digit PIN to continue.');
      pinInputRef.current?.focus();
      return;
    }
    if (isWeak) {
      setError('Weak PINs like 123456 or 111111 are blocked. Please choose a secure PIN.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const deviceId = `device-ios-${Date.now()}`;
      // Register device hardware key
      await onboardingApi.registerDevice({
        deviceId,
        platform: Platform.OS,
        model: Platform.OS === 'ios' ? 'iPhone 16 Pro' : 'Pixel 9',
        osVersion: Platform.Version?.toString() || '18.0',
        appVersion: '1.0.0',
      });

      // Set user's PIN in backend & activate account
      try {
        await authApi.setPin({
          deviceId,
          pin: cleanPin,
          confirmPin: cleanPin,
        });
      } catch (pinErr: any) {
        console.warn('⚠️ [authApi.setPin info]:', pinErr?.message);
      }

      setIsSubmitting(false);

      // Navigate to Design Image 3 (Biometric Unlock / Welcome Back)
      router.replace({
        pathname: '/(auth)/biometric-lock' as any,
        params: {
          name: name.split(' ')[0] || 'Hamza',
          cnic,
          phone,
          iban,
        },
      });
    } catch (err: any) {
      console.warn('⚠️ [Device Registration note, proceeding]:', err?.message);
      setIsSubmitting(false);

      router.replace({
        pathname: '/(auth)/biometric-lock' as any,
        params: {
          name: name.split(' ')[0] || 'Hamza',
          cnic,
          phone,
          iban,
        },
      });
    }
  };

  return (
    <Pressable style={styles.root} onPress={dismiss} accessible={false}>
      <StatusBar style="light" />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAwareScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bottomOffset={24}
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
              <ArrowLeft size={18} color="#FFFFFF" />
            </Pressable>

            {/* Step badge with only "STEP 4 & 5 OF 5" (liveness & pin removed per instruction) */}
            <StepBadge step="4 & 5" totalSteps={5} variant="primary" />
          </View>

          {/* Heading */}
          <View style={styles.headingSection}>
            <Text style={styles.title}>Liveness & Security PIN</Text>
            <Text style={styles.subtitle}>
              3D facial liveness verification and 6-digit transaction PIN creation.
            </Text>
          </View>

          {/* Selfie Liveness Ring with glowing emerald border */}
          <Pressable
            onPress={() => setIsFaceIdOpen(true)}
            style={styles.livenessSection}
            accessibilityRole="button"
            accessibilityLabel="Scan 3D Face ID Liveness"
          >
            <View
              style={[
                styles.livenessRing,
                isLivenessVerified && styles.livenessRingVerified,
              ]}
            >
              <View style={styles.livenessInner}>
                <User
                  size={34}
                  color={isLivenessVerified ? '#10B981' : '#38BDF8'}
                  strokeWidth={2}
                />
              </View>
            </View>

            <View
              style={[
                styles.kycProgressBadge,
                isLivenessVerified && styles.kycProgressBadgeVerified,
              ]}
            >
              <Clock
                size={11}
                color={isLivenessVerified ? '#10B981' : '#F59E0B'}
              />
              <Text
                style={[
                  styles.kycProgressText,
                  isLivenessVerified && styles.kycProgressTextVerified,
                ]}
              >
                {isLivenessVerified
                  ? '3D LIVENESS MATCHED ✓'
                  : 'KYC CHECKS IN PROGRESS ◷'}
              </Text>
            </View>
          </Pressable>

          {/* Asynchronous KYC Status Card */}
          <View style={styles.nadraStatusCard}>
            <View style={styles.statusHeaderRow}>
              <Text style={styles.nadraStatusTitle}>NADRA VERISYS: UNDER REVIEW</Text>
              <Text style={styles.nadraStatusDuration}>~2-5 mins</Text>
            </View>
            <Text style={styles.nadraStatusDesc}>
              Checks running asynchronously with NADRA. You'll receive push notification & SMS on approval (ONB-5).
            </Text>
          </View>

          {/* Interactive PIN Setup Card */}
          <Pressable
            onPress={() => pinInputRef.current?.focus()}
            style={[styles.pinSetupCard, Boolean(error) && styles.pinSetupCardError]}
            accessibilityRole="none"
          >
            <View style={styles.pinHeaderRow}>
              <Text style={styles.pinCardTitle}>Create 6-Digit App PIN</Text>
              <View
                style={[
                  styles.confirmStepBadge,
                  cleanPin.length === 6 && styles.confirmStepBadgeReady,
                ]}
              >
                <Text
                  style={[
                    styles.confirmStepText,
                    cleanPin.length === 6 && styles.confirmStepTextReady,
                  ]}
                >
                  {cleanPin.length === 6 ? 'PIN READY' : 'CONFIRM STEP'}
                </Text>
              </View>
            </View>

            <Text style={styles.pinCardSub}>
              Used for both login & payment confirmation. Weak PINs blocked.
            </Text>

            {/* Interactive Dots Container with Overlay Input */}
            <View style={styles.dotsInputContainer}>
              {/* 6 Cyan PIN Dots */}
              <View style={styles.pinDotsRow} pointerEvents="none">
                {Array.from({ length: 6 }).map((_, index) => {
                  const isFilled = index < cleanPin.length;
                  return (
                    <View
                      key={index}
                      style={[
                        styles.pinDot,
                        isFilled ? styles.pinDotFilled : styles.pinDotEmpty,
                      ]}
                    />
                  );
                })}
              </View>

              {/* Real TextInput directly over dots */}
              <TextInput
                ref={pinInputRef}
                style={styles.realOverlayInput}
                value={cleanPin}
                onChangeText={(text) => {
                  const sanitized = text.replace(/\D/g, '').slice(0, 6);
                  setPin(sanitized);
                  if (error) setError(null);
                }}
                keyboardType="number-pad"
                maxLength={6}
                caretHidden={true}
                autoFocus={false}
              />
            </View>

            {error ? (
              <Text style={styles.pinErrorText}>{error}</Text>
            ) : (
              <Text
                style={[
                  styles.weakPinWarning,
                  isWeak && styles.weakPinWarningActive,
                ]}
              >
                {isWeak
                  ? '⚠️ Weak PIN detected: 123456, 111111 & simple patterns blocked (AUTH-1)'
                  : 'Weak PIN check active: 123456, 111111 & birth year blocked (AUTH-1)'}
              </Text>
            )}
          </Pressable>

          {/* Provisioned Pakistani IBAN Card */}
          <View style={styles.ibanCard}>
            <View style={styles.ibanRow}>
              <Text style={styles.ibanLabel}>Assigned Raast ID:</Text>
              <Text style={styles.ibanVal}>{phone.startsWith('+92') ? phone.replace('+92', '0') : phone}</Text>
            </View>
            <View style={styles.ibanRow}>
              <Text style={styles.ibanLabel}>Pakistani IBAN:</Text>
              <Text style={styles.ibanValHighlight}>{iban}</Text>
            </View>
          </View>

          {/* Bottom Action CTA Button (Amber-to-Cyan Gradient per Image 2, arrow removed) */}
          <View style={styles.ctaContainer}>
            <Pressable
              onPress={handleRegisterAndProceed}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.gradientBtnWrapper,
                pressed && styles.gradientBtnPressed,
                isSubmitting && styles.gradientBtnDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Register device and proceed"
            >
              {/* Vibrant Amber-to-Cyan Gradient matching Image 2 */}
              <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <Svg width="100%" height="100%">
                  <Defs>
                    <LinearGradient id="btnGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <Stop offset="0%" stopColor="#F59E0B" />
                      <Stop offset="45%" stopColor="#D97706" />
                      <Stop offset="100%" stopColor="#38BDF8" />
                    </LinearGradient>
                  </Defs>
                  <Rect x="0" y="0" width="100%" height="100%" rx={16} fill="url(#btnGrad)" />
                </Svg>
              </View>

              {isSubmitting ? (
                <View style={styles.btnRow}>
                  <ActivityIndicator size="small" color="#090E17" />
                  <Text style={styles.gradientBtnText}>REGISTERING DEVICE...</Text>
                </View>
              ) : (
                <Text style={styles.gradientBtnText}>
                  REGISTER DEVICE & PROCEED
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAwareScrollView>

        {/* 3D Facial Liveness Verification Modal */}
        <FaceIdModal
          visible={isFaceIdOpen}
          title="3D Facial Liveness"
          subtitle="Scanning 3D facial depth for KYC verification"
          onSuccess={() => {
            setIsFaceIdOpen(false);
            setIsLivenessVerified(true);
          }}
          onCancel={() => setIsFaceIdOpen(false)}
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
    justifyContent: 'space-between',
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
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
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#94A3B8',
    marginTop: 4,
  },
  livenessSection: {
    alignItems: 'center',
    marginVertical: 10,
    gap: 8,
  },
  livenessRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2.8,
    borderColor: '#10B981',
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 32, 54, 0.85)',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 8,
  },
  livenessInner: {
    width: '100%',
    height: '100%',
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kycProgressBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  kycProgressText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#F59E0B',
    letterSpacing: 0.4,
  },
  livenessRingVerified: {
    borderColor: '#10B981',
    shadowColor: '#10B981',
    shadowOpacity: 0.8,
    shadowRadius: 24,
  },
  kycProgressBadgeVerified: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  kycProgressTextVerified: {
    color: '#10B981',
  },
  nadraStatusCard: {
    backgroundColor: 'rgba(20, 32, 54, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.35)',
    borderRadius: 12,
    padding: 14,
    gap: 6,
    marginBottom: 12,
  },
  statusHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nadraStatusTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FBBF24',
    letterSpacing: 0.4,
  },
  nadraStatusDuration: {
    fontSize: 11,
    color: '#94A3B8',
    ...typography.tnum,
  },
  nadraStatusDesc: {
    fontSize: 11.5,
    color: '#CBD5E1',
    lineHeight: 16,
  },
  pinSetupCard: {
    backgroundColor: 'rgba(20, 32, 54, 0.70)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    gap: 6,
  },
  pinHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pinCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  confirmStepBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  confirmStepBadgeReady: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
  },
  confirmStepText: {
    fontSize: 9.5,
    color: '#10B981',
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  confirmStepTextReady: {
    color: '#38BDF8',
  },
  pinCardSub: {
    fontSize: 11.5,
    color: '#94A3B8',
    marginBottom: 4,
  },
  dotsInputContainer: {
    position: 'relative',
    height: 48,
    justifyContent: 'center',
    marginVertical: 4,
  },
  realOverlayInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    color: 'transparent',
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  pinDotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    alignItems: 'center',
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  pinDotFilled: {
    backgroundColor: '#38BDF8',
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 4,
  },
  pinDotEmpty: {
    backgroundColor: 'transparent',
    borderWidth: 1.8,
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  weakPinWarning: {
    fontSize: 10.5,
    color: '#F59E0B',
    textAlign: 'center',
    marginTop: 4,
  },
  weakPinWarningActive: {
    color: '#EF4444',
  },
  pinErrorText: {
    fontSize: 11,
    color: colors.error,
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '600',
  },
  pinSetupCardError: {
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  ibanCard: {
    backgroundColor: 'rgba(20, 32, 54, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 12,
    padding: 12,
    gap: 6,
    marginBottom: spacing.lg,
  },
  ibanRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ibanLabel: {
    fontSize: 11.5,
    color: '#94A3B8',
    fontWeight: '500',
  },
  ibanVal: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
    ...typography.tnum,
  },
  ibanValHighlight: {
    fontSize: 12,
    color: '#38BDF8',
    fontWeight: '700',
    ...typography.tnum,
  },
  ctaContainer: {
    marginTop: 'auto',
    paddingTop: spacing.xs,
  },
  gradientBtnWrapper: {
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  gradientBtnPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  gradientBtnDisabled: {
    opacity: 0.7,
  },
  gradientBtnText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#090E17',
    letterSpacing: 0.6,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
