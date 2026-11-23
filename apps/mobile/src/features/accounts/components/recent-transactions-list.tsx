import React from 'react';
import { View, Text, Pressable } from '@/tw';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { Transaction } from '../types';

interface RecentTransactionsListProps {
  transactions: Transaction[];
  onSelectTransaction: (txn: Transaction) => void;
  onSeeAll?: () => void;
}

export function RecentTransactionsList({
  transactions,
  onSelectTransaction,
}: RecentTransactionsListProps) {
  const formatAmount = (val: string) => {
    const num = parseFloat(val);
    if (isNaN(num)) return val;
    return num.toLocaleString('en-PK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <View className="my-1">
      {transactions.map((txn, index) => {
        const isCredit = txn.direction === 'credit';
        const formattedAmount = formatAmount(txn.amount.amount);

        return (
          <Pressable
            key={txn.id || index}
            onPress={() => onSelectTransaction(txn)}
            className={`flex-row items-center py-3.5 px-1 active:opacity-75 ${
              index < transactions.length - 1 ? 'border-b border-white/[0.06]' : ''
            }`}
            accessibilityRole="button"
            accessibilityLabel={`${txn.counterparty.name}, ${isCredit ? 'credit' : 'debit'} ${formattedAmount} rupees`}
          >
            {/* Left Square Icon Box */}
            <View
              className={`w-11 h-11 rounded-[14px] items-center justify-center mr-3.5 ${
                isCredit ? 'bg-[#062E20]' : 'bg-[#361219]'
              }`}
            >
              {isCredit ? (
                <ArrowDownLeft size={20} color="#10B981" strokeWidth={2.4} />
              ) : (
                <ArrowUpRight size={20} color="#EF4444" strokeWidth={2.4} />
              )}
            </View>

            {/* Middle Title & Subtitle */}
            <View className="flex-1 justify-center">
              <Text className="text-[15px] font-bold text-white tracking-tight mb-0.5" numberOfLines={1}>
                {txn.counterparty.name}
              </Text>
              <Text className="text-[12px] font-medium text-slate-400 leading-4" numberOfLines={1}>
                {txn.description}
              </Text>
            </View>

            {/* Right Formatted Amount */}
            <Text
              className={`text-[15px] font-bold tracking-tight ${
                isCredit ? 'text-[#10B981]' : 'text-[#EF4444]'
              }`}
            >
              {isCredit ? '+' : '-'} Rs {formattedAmount}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
