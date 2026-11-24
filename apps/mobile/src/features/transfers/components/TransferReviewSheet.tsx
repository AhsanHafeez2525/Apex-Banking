import React, { useState } from 'react';
import { Modal, ActivityIndicator, Alert } from 'react-native';
import { View, Text, Pressable, ScrollView } from '@/tw';
import {
  X,
  Fingerprint,
  ShieldCheck,
  CheckCircle2,
  Lock,
  AlertCircle,
  Zap,
} from 'lucide-react-native';
import { Beneficiary } from '@/features/beneficiaries/types';
import { biometricService } from '@/services/biometric-service';
import { transfersApi } from '../api/transfers-api';
import { Transfer } from '../types';
import { GradientButton } from '@/components/ui/gradient-button';

interface TransferReviewSheetProps {
  visible: boolean;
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
  onChallengeRequired: (challengeId: string) => void;
}

export const TransferReviewSheet: React.FC<TransferReviewSheetProps> = ({
  visible,
  beneficiary,
  transferData,
  onClose,
  onSuccess,
  onChallengeRequired,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const amountNum = parseFloat(transferData.amount) || 0;
  const formattedAmount = `Rs ${amountNum.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const handleConfirmAndSend = async () => {
    setSubmitting(true);
    setErrorMessage(null);

    try {
      // 1. Biometric / Hardware Authentication (DI-15, TRF-6)
      const auth = await biometricService.authenticate(`Authorize transfer of ${formattedAmount}`);
      if (!auth.success) {
        setErrorMessage(auth.error || 'Biometric authentication was cancelled');
        setSubmitting(false);
        return;
      }

      // 2. Submit transfer with idempotency key
      const idempotencyKey = `idem-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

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
          deviceSignature: 'sig_dev_enclave_mock_verified',
        },
      );

      onSuccess(res);
      onClose();
    } catch (err: any) {
      if (err.status === 428 || err.error === 'CHALLENGE_REQUIRED') {
        const challengeId = err.meta?.challengeId;
        onChallengeRequired(challengeId);
      } else {
        setErrorMessage(err.message || 'Transfer failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/75">
        <View className="bg-[#0D1627] rounded-t-3xl border-t border-white/10 p-5 max-h-[85%]">
          {/* Sheet Handle */}
          <View className="w-10 h-1.5 rounded-full bg-white/20 self-center mb-4" />

          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-white/10">
            <View>
              <Text className="text-white font-extrabold text-xl">Review Transfer</Text>
              <Text className="text-slate-400 text-xs">Verify details before single-tap authorization</Text>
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
            {/* Amount Banner */}
            <View className="p-4 rounded-2xl bg-[rgba(20,32,54,0.85)] border border-white/10 items-center mb-4">
              <Text className="text-slate-400 text-xs font-bold uppercase">Total Transfer Amount</Text>
              <Text className="text-white font-black text-3xl font-mono mt-1">
                {formattedAmount}
              </Text>
              <View className="flex-row items-center mt-2 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30">
                <ShieldCheck size={12} color="#10B981" />
                <Text className="text-[#10B981] text-[11px] font-bold ml-1">
                  Zero Interbank SBP Fee
                </Text>
              </View>
            </View>

            {/* Details Card */}
            <View className="p-4 rounded-2xl bg-[rgba(20,32,54,0.70)] border border-white/10 mb-4">
              <View className="flex-row justify-between py-2.5 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Recipient Name</Text>
                <Text className="text-white font-bold text-xs">{beneficiary.title}</Text>
              </View>

              <View className="flex-row justify-between py-2.5 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Destination Bank</Text>
                <Text className="text-white font-semibold text-xs">{beneficiary.bankName || 'HBL'}</Text>
              </View>

              <View className="flex-row justify-between py-2.5 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Account / Raast ID</Text>
                <Text className="text-white font-mono text-xs">{beneficiary.maskedAccount}</Text>
              </View>

              <View className="flex-row justify-between py-2.5 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Payment Rail</Text>
                <View className="flex-row items-center">
                  <Zap size={12} color="#38BDF8" />
                  <Text className="text-[#38BDF8] font-bold text-xs ml-1">
                    {beneficiary.rail.toUpperCase()} (Instant)
                  </Text>
                </View>
              </View>

              <View className="flex-row justify-between py-2.5 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Transfer Purpose</Text>
                <Text className="text-white font-semibold text-xs">{transferData.purposeLabel}</Text>
              </View>

              {transferData.note && (
                <View className="flex-row justify-between py-2.5">
                  <Text className="text-slate-400 text-xs">Note</Text>
                  <Text className="text-slate-200 text-xs font-medium">{transferData.note}</Text>
                </View>
              )}
            </View>

            {/* Error Display */}
            {errorMessage && (
              <View className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 mb-4 flex-row items-center">
                <AlertCircle size={16} color="#EF4444" />
                <Text className="text-[#EF4444] text-xs ml-2 flex-1">{errorMessage}</Text>
              </View>
            )}

            {/* Single-Tap Biometric Confirmation Button (DI-15, WCAG 2.5.1) */}
            <View className="mb-6">
              <GradientButton
                title={`CONFIRM & SEND ${formattedAmount}`}
                onPress={handleConfirmAndSend}
                loading={submitting}
                loadingText="AUTHORIZING & EXECUTING..."
                icon={<Fingerprint size={20} color="#090E17" strokeWidth={2.4} />}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
