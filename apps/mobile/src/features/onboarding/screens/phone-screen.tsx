import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
} from 'react-native';
import { View, Text, Pressable, SafeAreaView } from '@/tw';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { ArrowLeft, Lock } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useKeyboard } from '@/hooks';
import { onboardingApi } from '../api/onboarding-api';
import { StepBadge } from '../components/step-badge';
import { PhoneInput } from '../components/phone-input';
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
    <Pressable className="flex-1 bg-[#080D1A]" onPress={dismiss} accessible={false}>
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

      <SafeAreaView className="flex-1 pt-2.5">
        <KeyboardAwareScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 16,
            paddingBottom: 24,
            justifyContent: 'space-between',
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bottomOffset={24}
        >
          {/* Top Section Container */}
          <View className="w-full">
            {/* Top Bar Navigation */}
            <View className="flex-row justify-between items-center mb-4 mt-1">
              <Pressable
                onPress={() => router.back()}
                className="w-[38px] h-[38px] rounded-full bg-white/[0.06] border border-white/10 items-center justify-center active:bg-white/[0.12]"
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
            <View className="gap-[25px]">
              {/* Heading */}
              <View>
                <Text className="text-[29px] font-black text-white leading-[35px] tracking-tight">
                  {"What's your mobile\nnumber?"}
                </Text>
                <Text className="text-[14.5px] text-slate-400 mt-1.5 leading-5">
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
              <View className="flex-row items-start gap-2.5 bg-[#101A2E]/75 border border-[#38BDF8]/25 rounded-xl px-3.5 py-2.5">
                <View className="mt-0.5">
                  <Lock size={16} color="#38BDF8" />
                </View>
                <Text className="flex-1 text-[13.5px] text-slate-400 leading-[18.5px]">
                  <Text className="text-white font-bold">Device Security: </Text>
                  We'll register this phone as your secure device. Your account will only work on this phone.
                </Text>
              </View>

              {/* Separate, Unbundled Consents (DI-04) */}
              <View className="gap-2">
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
          <View className="mt-auto pt-4">
            <Pressable
              onPress={handleSendCode}
              disabled={!canSubmit}
              className={`rounded-2xl h-[54px] items-center justify-center active:opacity-90 ${
                canSubmit
                  ? 'bg-[#0284C7] shadow-lg shadow-[#0284C7]/50'
                  : 'bg-[#142033] border border-white/[0.08]'
              }`}
              accessibilityRole="button"
              accessibilityLabel="Accept terms and send verification code"
              accessibilityState={{ disabled: !canSubmit, busy: isSubmitting }}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#090E17" size="small" />
              ) : (
                <Text
                  className={`text-[14.5px] font-extrabold tracking-wider ${
                    canSubmit ? 'text-white' : 'text-slate-500'
                  }`}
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
