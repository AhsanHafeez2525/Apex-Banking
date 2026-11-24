import React from 'react';
import { Modal, ScrollView, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable } from '@/tw';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Share2,
  Download,
  Check,
  ShieldCheck,
} from 'lucide-react-native';
import { BillReceipt } from '../types';

interface BillReceiptModalProps {
  visible: boolean;
  receipt: BillReceipt | null;
  onClose: () => void;
}

export const BillReceiptModal: React.FC<BillReceiptModalProps> = ({
  visible,
  receipt,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  if (!receipt) return null;

  const isCompleted = receipt.status === 'completed';
  const isPending = receipt.status === 'pending';
  const isFailed = receipt.status === 'failed';

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Apex Digital Banking Receipt\nBiller: ${receipt.billerName}\nConsumer: ${receipt.consumerNo}\nAmount: Rs ${receipt.amount.amount}\nReference: ${receipt.aggregatorRef}\nStatus: ${receipt.status.toUpperCase()}`,
      });
    } catch {
      // Ignore
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/90 justify-end">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          className="bg-[#0B132B] rounded-t-3xl border-t border-white/10 max-h-[92%] p-5"
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Status Icon & Header */}
            <View className="items-center justify-center my-4">
              <View
                className={`w-16 h-16 rounded-full items-center justify-center mb-3 ${
                  isCompleted
                    ? 'bg-[#10B981]/20 border border-[#10B981]/40'
                    : isPending
                    ? 'bg-[#F59E0B]/20 border border-[#F59E0B]/40'
                    : 'bg-[#EF4444]/20 border border-[#EF4444]/40'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 size={34} color="#10B981" />
                ) : isPending ? (
                  <Clock size={34} color="#F59E0B" />
                ) : (
                  <AlertCircle size={34} color="#EF4444" />
                )}
              </View>

              <Text className="text-xl font-black text-white text-center">
                {isCompleted
                  ? 'Payment Successful'
                  : isPending
                  ? 'Payment Pending'
                  : 'Payment Failed'}
              </Text>

              <Text className="text-xs text-[#94A3B8] text-center mt-1 max-w-[280px]">
                {isCompleted
                  ? `Your bill payment to ${receipt.billerName} has been processed.`
                  : isPending
                  ? `Payment is being processed with ${receipt.billerName}. Don't pay this bill again — we will notify you.`
                  : 'The transaction could not be processed. Any debited amount has been reversed.'}
              </Text>
            </View>

            {/* Amount Hero Card */}
            <View className="bg-[#142036]/80 border border-white/10 rounded-2xl p-4 items-center mb-4">
              <Text className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider mb-0.5">
                AMOUNT PAID
              </Text>
              <Text className="text-3xl font-black text-white">
                Rs {parseFloat(receipt.amount.amount).toLocaleString('en-PK', { minimumFractionDigits: 2 })}
              </Text>
              <Text className="text-[11px] font-mono text-[#38BDF8] mt-1">
                Ref: {receipt.aggregatorRef}
              </Text>
            </View>

            {/* Receipt Breakdown */}
            <View className="bg-[#142036]/50 border border-white/5 rounded-2xl p-4 mb-4">
              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-xs text-[#94A3B8]">Biller Name</Text>
                <Text className="text-xs font-bold text-white">
                  {receipt.billerName} ({receipt.category})
                </Text>
              </View>

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-xs text-[#94A3B8]">Consumer Number</Text>
                <Text className="text-xs font-mono font-bold text-white">
                  {receipt.consumerNo}
                </Text>
              </View>

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-xs text-[#94A3B8]">Customer on Bill</Text>
                <Text className="text-xs font-bold text-white">
                  {receipt.customerName}
                </Text>
              </View>

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-xs text-[#94A3B8]">STAN / Trace No</Text>
                <Text className="text-xs font-mono text-[#E2E8F0]">
                  {receipt.stan}
                </Text>
              </View>

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-xs text-[#94A3B8]">Payment Rail</Text>
                <Text className="text-xs font-semibold text-[#38BDF8]">
                  {receipt.rail}
                </Text>
              </View>

              <View className="flex-row justify-between py-2 border-b border-white/5">
                <Text className="text-xs text-[#94A3B8]">Paid From</Text>
                <Text className="text-xs font-mono text-[#E2E8F0]">
                  {receipt.fromAccountMasked}
                </Text>
              </View>

              <View className="flex-row justify-between py-2">
                <Text className="text-xs text-[#94A3B8]">Date & Time (PKT)</Text>
                <Text className="text-xs font-bold text-white">
                  {receipt.timestampPkt}
                </Text>
              </View>
            </View>

            {/* Action Buttons */}
            <View className="flex-row gap-3 mb-3">
              <Pressable
                onPress={handleShare}
                className="flex-1 py-3 bg-[#142036] border border-white/10 rounded-xl flex-row items-center justify-center active:bg-[#1E293B]"
              >
                <Share2 size={16} color="#38BDF8" className="mr-1.5" />
                <Text className="text-xs font-bold text-[#38BDF8] uppercase tracking-wider">
                  Share
                </Text>
              </Pressable>

              <Pressable
                onPress={onClose}
                className="flex-1 py-3 bg-[#10B981]/20 border border-[#10B981]/40 rounded-xl flex-row items-center justify-center active:bg-[#10B981]/30"
              >
                <Check size={16} color="#10B981" className="mr-1.5" />
                <Text className="text-xs font-bold text-[#10B981] uppercase tracking-wider">
                  Done
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
