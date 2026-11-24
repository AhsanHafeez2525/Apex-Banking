import React from 'react';
import { Modal, Share, Alert } from 'react-native';
import { View, Text, Pressable, ScrollView } from '@/tw';
import {
  X,
  Check,
  Clock,
  AlertTriangle,
  Share2,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react-native';
import { Transfer } from '../types';
import { GradientButton } from '@/components/ui/gradient-button';

interface TransferReceiptModalProps {
  visible: boolean;
  transfer: Transfer | null;
  onClose: () => void;
}

export const TransferReceiptModal: React.FC<TransferReceiptModalProps> = ({
  visible,
  transfer,
  onClose,
}) => {
  if (!transfer) return null;

  const isCompleted = transfer.status === 'completed';
  const isPending = transfer.status === 'pending' || transfer.status === 'initiated';
  const isFailed = transfer.status === 'failed';

  const amountNum = parseFloat(transfer.amount.amount) || 0;
  const formattedAmount = `Rs ${amountNum.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const handleShare = async () => {
    try {
      const message = `Apex Mobile Banking Transfer Receipt\nStatus: ${transfer.status.toUpperCase()}\nAmount: ${formattedAmount}\nRecipient: ${transfer.counterparty.title}\nAccount: ${transfer.counterparty.maskedAccount}\nBank: ${transfer.counterparty.bankName || 'Interbank'}\nRef (RRN): ${transfer.networkRef || 'N/A'}\nDate: ${new Date(transfer.createdAt).toLocaleString('en-PK')}\nProcessed via SBP Raast / 1LINK`;
      await Share.share({ message, title: 'Transfer Receipt' });
    } catch (err: any) {
      console.log('Error sharing receipt:', err.message);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/80">
        <View className="bg-[#080D1A] rounded-t-3xl border-t border-white/10 p-5 max-h-[92%]">
          {/* Top Bar with Multi-State Outcome Indicator (DI-16) */}
          <View className="flex-row items-center justify-between pb-3 border-b border-white/10">
            <Pressable
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:opacity-75"
            >
              <X size={18} color="#FFFFFF" />
            </Pressable>

            {/* Outcome Tag */}
            <View className="flex-row gap-1.5">
              {isCompleted && (
                <View className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-500/40">
                  <Text className="text-[#10B981] text-[11px] font-bold">✓ COMPLETED</Text>
                </View>
              )}
              {isPending && (
                <View className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-500/40">
                  <Text className="text-[#F59E0B] text-[11px] font-bold">◷ PENDING</Text>
                </View>
              )}
              {isFailed && (
                <View className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/40">
                  <Text className="text-[#EF4444] text-[11px] font-bold">✕ FAILED</Text>
                </View>
              )}
            </View>

            <View className="w-8" />
          </View>

          <ScrollView className="mt-4" showsVerticalScrollIndicator={false}>
            {/* Glowing Hero Outcome */}
            <View className="items-center mb-5">
              {isCompleted && (
                <View className="w-16 h-16 rounded-full bg-emerald-500/20 items-center justify-center mb-3 border border-emerald-500/40 shadow-lg shadow-emerald-500/40">
                  <View className="w-10 h-10 rounded-full bg-[#10B981] items-center justify-center">
                    <Check size={22} color="#090E17" strokeWidth={3.5} />
                  </View>
                </View>
              )}

              {isPending && (
                <View className="w-16 h-16 rounded-full bg-amber-500/20 items-center justify-center mb-3 border border-amber-500/40 shadow-lg shadow-amber-500/40">
                  <View className="w-10 h-10 rounded-full bg-[#F59E0B] items-center justify-center">
                    <Clock size={22} color="#090E17" strokeWidth={3} />
                  </View>
                </View>
              )}

              {isFailed && (
                <View className="w-16 h-16 rounded-full bg-rose-500/20 items-center justify-center mb-3 border border-rose-500/40 shadow-lg shadow-rose-500/40">
                  <View className="w-10 h-10 rounded-full bg-[#EF4444] items-center justify-center">
                    <X size={22} color="#FFFFFF" strokeWidth={3.5} />
                  </View>
                </View>
              )}

              <Text className="text-white font-extrabold text-2xl tracking-tight">
                {isCompleted
                  ? 'Transfer Complete!'
                  : isPending
                  ? 'Transfer Processing'
                  : 'Transfer Failed'}
              </Text>

              <Text className="text-slate-400 text-xs mt-1 text-center px-4 leading-4">
                {isCompleted
                  ? 'Raast SBP Settlement Executed Successfully'
                  : isPending
                  ? "Your transfer is being processed. We'll notify you as soon as it's confirmed. Do not send it again."
                  : 'No money left your account. Rail was unable to process request.'}
              </Text>

              <Text className="text-white font-black text-3xl font-mono mt-3">
                {formattedAmount}
              </Text>
            </View>

            {/* Audit Receipt Card with Masked Phone (TRF-8, DI-16) */}
            <View className="p-4 rounded-2xl bg-[rgba(20,32,54,0.70)] border border-white/10 mb-5">
              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Recipient Name</Text>
                <Text className="text-white font-bold text-xs">{transfer.counterparty.title}</Text>
              </View>

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Destination Bank</Text>
                <Text className="text-white font-semibold text-xs">
                  {transfer.counterparty.bankName || 'Interbank'}
                </Text>
              </View>

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Masked Account / Raast</Text>
                <Text className="text-white font-mono text-xs">
                  {transfer.counterparty.maskedAccount}
                </Text>
              </View>

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Payment Rail</Text>
                <Text className="text-[#38BDF8] font-bold text-xs">
                  {transfer.rail.toUpperCase()} SBP Switch
                </Text>
              </View>

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Reference (RRN)</Text>
                <Text className="text-white font-mono text-xs">{transfer.networkRef || 'RRN602614857302'}</Text>
              </View>

              {transfer.stan && (
                <View className="flex-row justify-between py-2 border-b border-white/5">
                  <Text className="text-slate-400 text-xs">STAN</Text>
                  <Text className="text-slate-300 font-mono text-xs">{transfer.stan}</Text>
                </View>
              )}

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Execution Time (PKT)</Text>
                <Text className="text-slate-300 text-xs">
                  {new Date(transfer.createdAt).toLocaleString('en-PK')}
                </Text>
              </View>

              <View className="flex-row justify-between py-2">
                <Text className="text-slate-400 text-xs">Fee & Charges</Text>
                <Text className="text-[#10B981] font-semibold text-xs">Rs 0.00 (Zero Fee)</Text>
              </View>
            </View>

            {/* Share & Done Actions */}
            <View className="flex-row gap-3 mb-8">
              <Pressable
                onPress={handleShare}
                className="flex-1 h-13 rounded-2xl bg-white/10 border border-white/15 flex-row items-center justify-center active:bg-white/20"
              >
                <Share2 size={16} color="#FFFFFF" />
                <Text className="text-white font-bold text-xs ml-2 uppercase tracking-wide">
                  Share Receipt
                </Text>
              </Pressable>

              <View className="flex-1">
                <GradientButton
                  title="DONE"
                  onPress={onClose}
                  height={52}
                  borderRadius={16}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
