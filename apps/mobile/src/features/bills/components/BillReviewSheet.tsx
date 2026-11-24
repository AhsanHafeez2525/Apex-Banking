import React, { useState } from 'react';
import { Modal, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable } from '@/tw';
import { X, ShieldCheck, Fingerprint, Lock, CheckCircle2 } from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';
import { biometricService } from '@/services/biometric-service';

interface BillReviewSheetProps {
  visible: boolean;
  billerName: string;
  category: string;
  consumerNo: string;
  customerName: string;
  amount: string;
  fee?: string;
  fromAccountMasked: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const BillReviewSheet: React.FC<BillReviewSheetProps> = ({
  visible,
  billerName,
  category,
  consumerNo,
  customerName,
  amount,
  fee = '0.00',
  fromAccountMasked,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const insets = useSafeAreaInsets();
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const amountNum = parseFloat(amount) || 0;
  const feeNum = parseFloat(fee) || 0;
  const totalDebit = (amountNum + feeNum).toFixed(2);

  const handleBiometricAuth = async () => {
    setAuthError('');
    setIsAuthenticating(true);

    try {
      const result = await biometricService.authenticate(
        `Authorize payment of Rs ${amountNum.toFixed(2)} to ${billerName}`,
      );

      if (result.success) {
        onConfirm();
      } else {
        setAuthError(result.error || 'Biometric authentication failed. Please try again.');
      }
    } catch {
      setAuthError('Authentication error. Please retry.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/85 justify-end">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          className="bg-[#0B132B] rounded-t-3xl border-t border-white/10 p-5"
        >
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-white/10 mb-4">
            <View>
              <Text className="text-base font-extrabold text-white">
                Review Bill Payment
              </Text>
              <Text className="text-xs text-[#94A3B8]">
                Please review payment details before authorizing
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cancel review"
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
            >
              <X size={18} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Amount Hero Banner */}
          <View className="bg-[#142036]/80 border border-white/10 rounded-2xl p-4 items-center justify-center mb-4">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1">
              TOTAL DEBIT AMOUNT
            </Text>
            <Text className="text-2xl font-black text-white">
              Rs {parseFloat(totalDebit).toLocaleString('en-PK', { minimumFractionDigits: 2 })}
            </Text>
            <View className="flex-row items-center gap-1 mt-1 bg-[#10B981]/15 px-2.5 py-0.5 rounded-full">
              <CheckCircle2 size={11} color="#10B981" />
              <Text className="text-[10px] font-bold text-[#10B981]">
                Zero Convenience Fee (Free)
              </Text>
            </View>
          </View>

          {/* Details Table */}
          <View className="bg-[#142036]/50 border border-white/5 rounded-2xl p-3.5 mb-4">
            <View className="flex-row justify-between py-2 border-b border-white/5">
              <Text className="text-xs text-[#94A3B8]">Biller</Text>
              <Text className="text-xs font-bold text-white">
                {billerName} ({category.toUpperCase()})
              </Text>
            </View>

            <View className="flex-row justify-between py-2 border-b border-white/5">
              <Text className="text-xs text-[#94A3B8]">Consumer Number</Text>
              <Text className="text-xs font-mono font-bold text-white">
                {consumerNo}
              </Text>
            </View>

            <View className="flex-row justify-between py-2 border-b border-white/5">
              <Text className="text-xs text-[#94A3B8]">Name on Bill</Text>
              <Text className="text-xs font-bold text-white">
                {customerName}
              </Text>
            </View>

            <View className="flex-row justify-between py-2 border-b border-white/5">
              <Text className="text-xs text-[#94A3B8]">Pay From</Text>
              <Text className="text-xs font-mono font-bold text-white">
                {fromAccountMasked}
              </Text>
            </View>

            <View className="flex-row justify-between py-2">
              <Text className="text-xs text-[#94A3B8]">Payment Rail</Text>
              <Text className="text-xs font-semibold text-[#38BDF8]">
                1LINK 1Bill Switch
              </Text>
            </View>
          </View>

          {authError ? (
            <View className="mb-3 p-2 bg-[#EF4444]/15 border border-[#EF4444]/30 rounded-xl">
              <Text className="text-xs text-[#EF4444] text-center">{authError}</Text>
            </View>
          ) : null}

          {/* Biometric Prompt Card */}
          <View className="flex-row items-center justify-between bg-[#1E293B]/60 p-3 rounded-xl mb-4 border border-white/5">
            <View className="flex-row items-center gap-2">
              <ShieldCheck size={18} color="#38BDF8" />
              <Text className="text-xs text-[#CBD5E1]">
                Protected by Biometric Security & SBP limits
              </Text>
            </View>
            <Fingerprint size={20} color="#F59E0B" />
          </View>

          {/* Signature Gradient CTA (NO ARROWS) */}
          <GradientButton
            title={`AUTHORIZE & PAY RS ${amountNum.toFixed(2)}`}
            onPress={handleBiometricAuth}
            loading={loading || isAuthenticating}
            loadingText="AUTHENTICATING..."
          />
        </View>
      </View>
    </Modal>
  );
};
