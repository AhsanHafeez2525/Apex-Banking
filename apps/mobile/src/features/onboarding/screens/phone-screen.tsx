import React, { useState } from 'react';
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
import { useRouter } from 'expo-router';
import { ArrowLeft, Lock } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { colors, radius, spacing } from '@/theme';
import { useKeyboard } from '@/hooks';
import { onboardingApi } from '../api/onboarding-api';
import { StepBadge } from '../components/step-badge';
import { formatPakistaniMobile, PhoneInput } from '../components/phone-input';
import { ConsentCheckbox } from '../components/consent-checkbox';
import { secureStorage } from '@/services/secure-storage';

export function PhoneScreen() {
  const router = useRouter();
  const { dismiss } = useKeyboard();

  const [rawPhone, setRawPhone] = useState('3');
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

  const handleSendCode = async () => {
    if (!isPhoneValid) {
      setError('Please enter a valid Pakistani mobile number starting with 3.');
      return;
    }
    if (!termsAccepted || !nadraAccepted) {
      setError('Please accept both consent items to continue.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await secureStorage.saveRegisteredPhone(rawPhone);
      const res = await onboardingApi.sendOtp(rawPhone);
      setIsSubmitting(false);
      router.push({
        pathname: '/(onboarding)/otp' as any,
        params: {
          phone: rawPhone,
          challengeId: res.challengeId,
          debugCode: res.debugCode || '',
        },
      });
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err.message || 'Failed to send OTP code. Please check your internet or try again later.');
    }
  };

  return (
    <Pressable style={styles.root} onPress={dismiss} accessible={false}>
      <StatusBar style="light" />

      {/* Subtle Ambient Radial Glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="ambientCyanGlow"
              cx="50%"
              cy="10%"
              rx="70%"
              ry="25%"
              fx="50%"
              fy="10%"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor="#0284C7" stopOpacity="0.18" />
              <Stop offset="50%" stopColor="#0284C7" stopOpacity="0.05" />
              <Stop offset="100%" stopColor="#080D1A" stopOpacity="0.0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambientCyanGlow)" />
        </Svg>
      </View>

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAwareScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bottomOffset={24}
        >
          {/* Top Section Container */}
          <View style={styles.topContainer}>
            {/* Top Bar Navigation */}
            <View style={styles.navBar}>
              <Pressable
                onPress={() => router.back()}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && styles.backButtonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                hitSlop={8}
              >
                <ArrowLeft size={18} color="#FFFFFF" />
              </Pressable>

              {/* Step badge with only "STEP 1 OF 5" */}
              <StepBadge step={1} totalSteps={5} />
            </View>

            {/* Content Group with 25px spacing */}
            <View style={styles.contentGroup}>
              {/* Heading */}
              <View style={styles.headingSection}>
                <Text style={styles.title}>
                  {"What's your mobile\nnumber?"}
                </Text>
                <Text style={styles.subtitle}>
                  {"We will send a 6-digit SMS verification code to\nverify and register this device."}
                </Text>
              </View>

              {/* Phone Input Box with Electric Cyan Border & Pakistan Flag */}
              <PhoneInput
                value={rawPhone}
                onChangePhone={handlePhoneChange}
                error={error}
              />

              {/* Device Binding Security Notice (DI-05) */}
              <View style={styles.securityNoticeCard}>
                <View style={styles.securityIconBox}>
                  <Lock size={16} color="#38BDF8" />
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
                  partnerBankName="[Partner Bank Ltd]"
                />
              </View>
            </View>
          </View>

          {/* Primary Action Button */}
          <View style={styles.submitContainer}>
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
                <ActivityIndicator color="#090E17" size="small" />
              ) : (
                <Text
                  style={[
                    styles.submitBtnText,
                    !canSubmit && styles.submitBtnTextDisabled,
                  ]}
                >
                  ACCEPT & SEND VERIFICATION CODE
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAwareScrollView>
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
    paddingTop: Platform.OS === 'ios' ? 10 : 16,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  topContainer: {
    width: '100%',
  },
  contentGroup: {
    gap: 25,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 4,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  headingSection: {
    marginBottom: 0,
  },
  title: {
    fontSize: 29,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 35,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14.5,
    color: '#94A3B8',
    marginTop: 6,
    lineHeight: 20,
  },
  securityNoticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(16, 26, 46, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.22)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 0,
  },
  securityIconBox: {
    marginTop: 2,
  },
  securityText: {
    flex: 1,
    fontSize: 13.5,
    color: '#94A3B8',
    lineHeight: 18.5,
  },
  securityBold: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
  consentsSection: {
    gap: 8,
    marginBottom: 0,
  },
  submitContainer: {
    marginTop: 'auto',
    paddingTop: 16,
  },
  submitBtn: {
    backgroundColor: '#0284C7',
    borderRadius: 14,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 4,
  },
  submitBtnDisabled: {
    backgroundColor: '#142033',
    shadowOpacity: 0,
    elevation: 0,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  submitBtnPressed: {
    opacity: 0.88,
  },
  submitBtnText: {
    fontSize: 14.5,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  submitBtnTextDisabled: {
    color: '#64748B',
  },
});
