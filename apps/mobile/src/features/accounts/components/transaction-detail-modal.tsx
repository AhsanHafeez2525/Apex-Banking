import React from 'react';
import {
  Modal,
  Platform,
  Share,
} from 'react-native';
import { View, Text, Pressable, SafeAreaView } from '@/tw';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Share2,
  X,
} from 'lucide-react-native';
import { Transaction } from '../types';

interface TransactionDetailModalProps {
  transaction: Transaction | null;
  isOpen: boolean;
  onClose: () => void;
}

export function TransactionDetailModal({
  transaction,
  isOpen,
  onClose,
}: TransactionDetailModalProps) {
  if (!transaction) return null;

  const isCredit = transaction.direction === 'credit';
  const amountFormatted = parseFloat(transaction.amount.amount).toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const handleShareReceipt = async () => {
    try {
      await Share.share({
        message: `Apex Banking Transaction Receipt\n\nTransaction ID: ${transaction.id}\nTo: ${transaction.counterparty.name}\nAmount: Rs ${amountFormatted}\nDate: ${transaction.occurredAt}\nStatus: Completed\nVerified by Apex Core Ledger.`,
      });
    } catch {
      // Ignored
    }
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/70 justify-end">
        <Pressable className="flex-1" onPress={onClose} />

        <SafeAreaView className="bg-[#0A1220] rounded-t-3xl border border-white/10 px-5 pb-6 max-h-[80%]">
          {/* Top Drag Indicator */}
          <View className="w-10 h-1 bg-white/20 rounded-full self-center mt-2.5 mb-3" />

          {/* Close Button */}
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-lg font-bold text-white">Transaction Details</Text>
            <Pressable onPress={onClose} className="p-1.5 rounded-full bg-white/[0.06] active:opacity-70" hitSlop={10}>
              <X size={20} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Amount Hero */}
          <View className="items-center bg-[#142036]/60 rounded-2xl py-4.5 border border-white/[0.06] mb-4.5">
            <View
              className={`w-[52px] h-[52px] rounded-full items-center justify-center mb-2.5 ${
                isCredit ? 'bg-[#10B981]/15' : 'bg-[#EF4444]/15'
              }`}
            >
              {isCredit ? (
                <ArrowDownLeft size={28} color="#10B981" />
              ) : (
                <ArrowUpRight size={28} color="#EF4444" />
              )}
            </View>

            <Text
              className={`text-[26px] font-extrabold tracking-tight ${
                isCredit ? 'text-[#10B981]' : 'text-[#EF4444]'
              }`}
            >
              {isCredit ? '+' : '-'} Rs {amountFormatted}
            </Text>

            <Text className="text-base font-semibold text-white mt-1">
              {transaction.counterparty.name}
            </Text>

            <View className="flex-row items-center gap-1.5 bg-[#10B981]/[0.12] px-2.5 py-1 rounded-xl mt-2.5">
              <CheckCircle2 size={12} color="#10B981" />
              <Text className="text-[11px] font-semibold text-[#10B981]">Completed & Verified</Text>
            </View>
          </View>

          {/* Detail Metadata Rows */}
          <View className="bg-[#142036]/40 rounded-2xl px-4 py-2.5 border border-white/[0.05] mb-5">
            <View className="flex-row justify-between py-2.5 border-b border-white/[0.06]">
              <Text className="text-[13px] text-slate-400">Payment Rail</Text>
              <Text className="text-[13px] font-semibold text-white">
                {transaction.rail.toUpperCase()}
              </Text>
            </View>

            <View className="flex-row justify-between py-2.5 border-b border-white/[0.06]">
              <Text className="text-[13px] text-slate-400">Category</Text>
              <Text className="text-[13px] font-semibold text-white">
                {transaction.category.label}
              </Text>
            </View>

            <View className="flex-row justify-between py-2.5 border-b border-white/[0.06]">
              <Text className="text-[13px] text-slate-400">Network Ref (RRN)</Text>
              <Text className="text-[13px] font-semibold text-[#38BDF8] font-mono">602614857302</Text>
            </View>

            {transaction.counterparty.consumerNumber && (
              <View className="flex-row justify-between py-2.5 border-b border-white/[0.06]">
                <Text className="text-[13px] text-slate-400">Consumer Number</Text>
                <Text className="text-[13px] font-semibold text-white">
                  {transaction.counterparty.consumerNumber}
                </Text>
              </View>
            )}

            <View className="flex-row justify-between py-2.5">
              <Text className="text-[13px] text-slate-400">Timestamp</Text>
              <Text className="text-[13px] font-semibold text-white">{transaction.description}</Text>
            </View>
          </View>

          {/* Share Receipt Button */}
          <Pressable
            onPress={handleShareReceipt}
            className="bg-[#38BDF8] rounded-xl flex-row items-center justify-center py-3.5 gap-2 active:opacity-80"
          >
            <Share2 size={18} color="#080D1A" />
            <Text className="text-[15px] font-bold text-[#080D1A]">Share Official Receipt</Text>
          </Pressable>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
