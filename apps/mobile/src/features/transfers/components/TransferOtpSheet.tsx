import React, { useState } from 'react';
import { Modal, ActivityIndicator } from 'react-native';
import { View, Text, TextInput, Pressable, ScrollView } from '@/tw';
import { X, KeyRound, ShieldAlert, AlertCircle } from 'lucide-react-native';
import { transfersApi } from '../api/transfers-api';
import { Transfer } from '../types';
import { Beneficiary } from '@/features/beneficiaries/types';

interface TransferOtpSheetProps {
  visible: boolean;
  challengeId: string | null;
  beneficiary: Beneficiary;
  transferData: {
    amount: string;
    fee: string;
    totalDebit: string;
    purposeCode: string;
    purposeLabel: string;
    note?: string;
    fromAccountId: string;
  };
  onClose: () => void;
  onSuccess: (transfer: Transfer) => void;
}

export const TransferOtpSheet: React.FC<TransferOtpSheetProps> = ({
  visible,
  challengeId,
  beneficiary,
  transferData,
  onClose,
  onSuccess,
}) => {
  if (!challengeId) return null;

  const [otpCode, setOtpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleVerifyAndSubmit = async () => {
    if (otpCode.length < 6) {
      setErrorMessage('Please enter the complete 6-digit code');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      // 1. Verify OTP
      await transfersApi.verifyTransferOtp(challengeId, otpCode.trim());

      // 2. Retry transfer with same challengeId
      const idempotencyKey = `idem-otp-${challengeId}`;
      const res = await transfersApi.createTransfer(
        {
          fromAccountId: transferData.fromAccountId,
          rail: beneficiary.rail,
          beneficiaryId: beneficiary.id,
          amount: { amount: transferData.amount, currency: 'PKR' },
          purposeCode: transferData.purposeCode,
          note: transferData.note,
        },
        {
          idempotencyKey,
          challengeId,
          deviceSignature: 'sig_dev_enclave_mock_verified',
        },
      );

      onSuccess(res);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'OTP verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/80">
        <View className="bg-[#0D1627] rounded-t-3xl border-t border-amber-500/30 p-5">
          <View className="flex-row items-center justify-between pb-3 border-b border-white/10">
            <View>
              <Text className="text-white font-extrabold text-lg">Step-Up Verification (TRF-6)</Text>
              <Text className="text-slate-400 text-xs">High-value transfer security challenge</Text>
            </View>
            <Pressable
              onPress={onClose}
              disabled={submitting}
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:opacity-75"
            >
              <X size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          <ScrollView className="mt-4" showsVerticalScrollIndicator={false}>
            <View className="w-12 h-12 rounded-full bg-amber-500/20 items-center justify-center mb-3">
              <KeyRound size={24} color="#F59E0B" />
            </View>

            <Text className="text-white font-bold text-base">Enter 6-Digit SMS Code</Text>
            <Text className="text-slate-300 text-xs mt-1 leading-5">
              Because this transfer is for{' '}
              <Text className="text-white font-bold font-mono">
                Rs {parseFloat(transferData.amount).toLocaleString('en-PK')}
              </Text>
              , an SMS verification OTP was sent to your registered phone (•••• 543).
            </Text>

            <View className="my-4">
              <TextInput
                value={otpCode}
                onChangeText={setOtpCode}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="123456"
                placeholderTextColor="#64748B"
                className="h-14 bg-black/50 border border-white/20 rounded-xl px-4 text-white text-2xl font-black tracking-widest text-center font-mono"
              />
              <Text className="text-slate-500 text-[11px] mt-1.5 text-center">
                Demo default code: <Text className="text-amber-400 font-bold">123456</Text>
              </Text>
            </View>

            {errorMessage && (
              <View className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 mb-4 flex-row items-center">
                <AlertCircle size={16} color="#EF4444" />
                <Text className="text-[#EF4444] text-xs ml-2 flex-1">{errorMessage}</Text>
              </View>
            )}

            <Pressable
              onPress={handleVerifyAndSubmit}
              disabled={submitting || otpCode.length < 6}
              className={`h-13 rounded-2xl items-center justify-center mb-4 ${
                submitting || otpCode.length < 6
                  ? 'bg-slate-700 opacity-60'
                  : 'bg-[#10B981] active:opacity-85'
              }`}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-slate-950 font-black text-sm uppercase tracking-wider">
                  Verify & Execute Transfer
                </Text>
              )}
            </Pressable>

            <Pressable onPress={onClose} className="py-2 items-center mb-4">
              <Text className="text-slate-400 text-xs">Cancel transfer</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
