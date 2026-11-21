import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Platform,
} from 'react-native';
import { View, Text, Pressable, SafeAreaView } from '@/tw';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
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
    <Pressable className="flex-1 bg-[#080D1A]" onPress={dismiss} accessible={false}>
      <StatusBar style="light" />

      <SafeAreaView className="flex-1">
        <KeyboardAwareScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 24,
          }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={20}
        >
          {/* Top Bar Navigation */}
          <View className="flex-row justify-between items-center mb-5">
            <Pressable
              onPress={() => router.back()}
              className="w-9 h-9 rounded-full bg-[#142036]/70 border border-white/[0.08] items-center justify-center active:opacity-75"
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={8}
            >
              <ArrowLeft size={18} color="#FFFFFF" />
            </Pressable>

            <StepBadge step={2} totalSteps={5} label="Verify Mobile" />
          </View>

          {/* Heading */}
          <View className="mb-5">
            <Text className="text-2xl font-bold text-white tracking-tight">Verify Your Mobile</Text>
            <Text className="text-sm text-slate-400 mt-1 leading-[18px]">
              Enter 6-digit code sent to{' '}
              <Text className="text-white font-bold font-mono">
                {maskPhoneNumber(phone)}
              </Text>{' '}
              ·{' '}
              <Text
                className="text-[#F59E0B] font-bold"
                onPress={handleChangeNumber}
                accessibilityRole="button"
              >
                Change
              </Text>
            </Text>
          </View>

          {/* Dev Mode OTP Indicator Banner */}
          {(debugCode || params.debugCode) && (
            <View className="flex-row items-center justify-center p-2 rounded-xl mb-4 bg-[#0284C7]/15 border border-[#38BDF8]/40">
              <Text className="text-xs text-[#38BDF8] font-medium">
                🧪 Dev OTP Code:{' '}
                <Text className="font-bold font-mono tracking-widest">{debugCode || params.debugCode}</Text>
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
          <View className="flex-row justify-between items-center my-3">
            <CountdownText
              secondsRemaining={session.expiresInSeconds}
              prefix="Expires in"
              warningThresholdSeconds={30}
            />

            <Text className="text-xs text-[#FBBF24] font-semibold">
              {session.attemptsRemaining}{' '}
              {session.attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining
            </Text>
          </View>

          {/* Resend Action */}
          <View className="items-center my-2">
            {session.resendCooldownSeconds > 0 ? (
              <Text className="text-xs text-slate-400">
                Resend code in {session.resendCooldownSeconds}s
              </Text>
            ) : (
              <Pressable
                onPress={handleResend}
                className="flex-row items-center gap-1.5 py-1 px-3 active:opacity-75"
                accessibilityRole="button"
                accessibilityLabel="Resend verification code"
              >
                <RefreshCw size={13} color="#38BDF8" />
                <Text className="text-[13px] font-semibold text-[#38BDF8]">Resend code</Text>
              </Pressable>
            )}
          </View>

          {/* Autofill & Security Policy Card (DI-02, DI-05) */}
          <View className="bg-[#142036]/70 border border-white/[0.08] rounded-2xl p-3.5 my-3">
            <View className="flex-row items-center gap-2 mb-1.5">
              <CheckCircle2 size={14} color="#10B981" />
              <Text className="text-xs font-semibold text-[#10B981]">
                iOS oneTimeCode & Android SMS Retriever autofill enabled
              </Text>
            </View>

            <Text className="text-xs text-slate-400 leading-4">
              <Text className="font-bold text-white">Security Rule: </Text>
              15-min lockout after 3 consecutive failed attempts (ONB-1). Device registered securely.
            </Text>
          </View>

          {/* Spacer & Verifying Indicator */}
          <View className="flex-1 justify-center items-center py-4">
            {state === 'verifying' && (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator size="small" color="#38BDF8" />
                <Text className="text-[13px] text-slate-400 font-medium">Verifying code...</Text>
              </View>
            )}
          </View>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </Pressable>
  );
}
