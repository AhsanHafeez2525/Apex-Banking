import React, { useState } from 'react';
import { Modal, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, TextInput, Pressable } from '@/tw';
import { X, KeyRound, ShieldAlert, AlertCircle } from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';
import { transfersApi } from '@/features/transfers/api/transfers-api';

interface BillOtpSheetProps {
  visible: boolean;
  challengeId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const BillOtpSheet: React.FC<BillOtpSheetProps> = ({
  visible,
  challengeId,
  onClose,
  onSuccess,
}) => {
  const insets = useSafeAreaInsets();
  if (!challengeId) return null;

  const [otpCode, setOtpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleVerify = async () => {
    if (otpCode.length < 6) {
      setErrorMessage('Please enter the complete 6-digit code');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      await transfersApi.verifyTransferOtp(challengeId, otpCode.trim());
      onSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'OTP verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/80 justify-end">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          className="bg-[#0B132B] rounded-t-3xl border-t border-white/10 p-5"
        >
          <View className="flex-row items-center justify-between pb-3 border-b border-white/10 mb-4">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-full bg-[#F59E0B]/20 items-center justify-center">
                <ShieldAlert size={16} color="#F59E0B" />
              </View>
              <Text className="text-base font-bold text-white">
                Step-Up Verification
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
            >
              <X size={18} color="#94A3B8" />
            </Pressable>
          </View>

          <Text className="text-xs text-[#94A3B8] mb-4">
            For high-value bill payments of Rs 100,000 or above, enter the 6-digit verification code sent to your registered mobile number (+92 300 •••• 567).
          </Text>

          {/* OTP Input */}
          <View className="mb-4">
            <View className="flex-row items-center bg-[#142036] border border-white/10 rounded-xl px-3.5 py-3">
              <KeyRound size={18} color="#94A3B8" className="mr-2" />
              <TextInput
                value={otpCode}
                onChangeText={(val) => {
                  setOtpCode(val.replace(/\D/g, ''));
                  setErrorMessage(null);
                }}
                placeholder="123456"
                placeholderTextColor="#64748B"
                keyboardType="number-pad"
                maxLength={6}
                className="flex-1 text-xl font-bold tracking-widest text-white"
              />
            </View>
            {errorMessage ? (
              <View className="flex-row items-center mt-1.5 gap-1">
                <AlertCircle size={13} color="#EF4444" />
                <Text className="text-xs text-[#EF4444]">{errorMessage}</Text>
              </View>
            ) : null}
          </View>

          <GradientButton
            title="VERIFY & CONTINUE"
            onPress={handleVerify}
            loading={submitting}
            loadingText="VERIFYING..."
          />
        </View>
      </View>
    </Modal>
  );
};
