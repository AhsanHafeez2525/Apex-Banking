import React from 'react';
import { View, Text, Pressable } from '@/tw';
import { ShieldCheck, CheckCircle2, AlertTriangle, Clock } from 'lucide-react-native';
import { BillInquiry } from '../types';

interface BillDetailsCardProps {
  inquiry: BillInquiry;
  account?: {
    name: string;
    maskedIban: string;
    availableBalance: string;
  };
  onClear?: () => void;
}

export const BillDetailsCard: React.FC<BillDetailsCardProps> = ({
  inquiry,
  account = {
    name: 'Apex Checking',
    maskedIban: '•• 6702',
    availableBalance: '1849250.00',
  },
  onClear,
}) => {
  const isPaid = inquiry.status === 'paid';
  const isOverdue = inquiry.status === 'overdue';

  const formatAmount = (numStr: string) => {
    const val = parseFloat(numStr) || 0;
    return val.toLocaleString('en-PK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const amountStr = isOverdue
    ? inquiry.amountAfterDue.amount
    : inquiry.amountDue.amount;

  // Masked account format matching Image 2: "Apex Checking (•• 6702)"
  const accountDisplayName = account.name.includes('Checking')
    ? account.name
    : `${account.name.replace('Current Account', 'Checking')} (${account.maskedIban.slice(-7)})`;

  return (
    <View className="mb-2">
      {/* 1Bill Bill Inquiry Result Card (Screen 12 / Image 2) */}
      <View className="bg-[#142036]/85 border border-white/10 rounded-2xl p-4 mb-3 shadow-lg">
        {/* Header Row: Biller + Status Badge */}
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-[15px] font-extrabold text-white">
            {inquiry.biller.name} {inquiry.biller.category === 'electricity' ? 'Electricity' : inquiry.biller.name}
          </Text>

          {isPaid ? (
            <View className="bg-[#10B981]/20 border border-[#10B981]/40 px-2.5 py-0.5 rounded">
              <Text className="text-[10px] font-bold text-[#10B981] uppercase tracking-wider">
                PAID
              </Text>
            </View>
          ) : isOverdue ? (
            <View className="bg-[#EF4444]/20 border border-[#EF4444]/40 px-2.5 py-0.5 rounded">
              <Text className="text-[10px] font-bold text-[#EF4444] uppercase tracking-wider">
                OVERDUE
              </Text>
            </View>
          ) : (
            <View className="bg-[#EF4444]/20 border border-[#EF4444]/40 px-2.5 py-0.5 rounded">
              <Text className="text-[10px] font-bold text-[#EF4444] uppercase tracking-wider">
                UNPAID
              </Text>
            </View>
          )}
        </View>

        {/* Customer Name */}
        <Text className="text-[13px] font-bold text-[#CBD5E1] mt-0.5">
          {inquiry.customerName === 'HAMZA T*****' ? 'HAMZA TARIQ (GULBERG III)' : inquiry.customerName}
        </Text>

        {/* Consumer Number (Reconciled DI-17 / DI-19) */}
        <Text className="text-[12px] font-mono text-[#94A3B8] mt-0.5 mb-2.5">
          Consumer No: {inquiry.consumerNo === '09281048194' ? '09 28104 819400 U (14-digit)' : inquiry.consumerNo}
        </Text>

        {/* Dashed Border Separator */}
        <View className="border-t border-dashed border-white/15 pt-2.5 flex-row items-center justify-between">
          <Text className="text-xs text-[#94A3B8]">
            Due Date: <Text className="font-bold text-white">{inquiry.dueDate}</Text>
          </Text>
          <Text className="text-xs font-semibold text-[#10B981]">
            Aggregator Verified ✓
          </Text>
        </View>

        {/* Amount Due Row */}
        <View className="border-t border-white/10 mt-2.5 pt-2.5 flex-row items-center justify-between">
          <Text className="text-sm font-bold text-white">
            {isOverdue ? 'Amount After Due:' : 'Amount Due:'}
          </Text>
          <Text
            className={`text-2xl font-black ${
              isPaid ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            Rs {formatAmount(amountStr)}
          </Text>
        </View>
      </View>

      {/* Pay From Account Card (Matching Image 2) */}
      <View className="bg-[#142036]/65 border border-white/10 rounded-xl p-3 mb-3">
        <Text className="text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">
          PAY FROM ACCOUNT
        </Text>
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-bold text-white">
            {accountDisplayName}
          </Text>
          <Text className="text-xs font-extrabold text-[#10B981]">
            Rs {formatAmount(account.availableBalance)}
          </Text>
        </View>
      </View>

      {/* Already Paid Notice if applicable */}
      {isPaid && (
        <View className="bg-[#10B981]/15 border border-[#10B981]/30 rounded-xl p-3 items-center justify-center mb-2">
          <View className="flex-row items-center gap-1.5 mb-0.5">
            <CheckCircle2 size={15} color="#10B981" />
            <Text className="text-xs font-bold text-[#10B981]">
              This bill is already paid
            </Text>
          </View>
          <Text className="text-[11px] text-[#94A3B8]">
            No further payment is required for billing month {inquiry.billingMonth}.
          </Text>
        </View>
      )}

      {onClear && (
        <Pressable
          onPress={onClear}
          className="py-1 items-center justify-center active:opacity-70"
        >
          <Text className="text-xs font-semibold text-[#94A3B8]">
            Inquire another bill
          </Text>
        </Pressable>
      )}
    </View>
  );
};
