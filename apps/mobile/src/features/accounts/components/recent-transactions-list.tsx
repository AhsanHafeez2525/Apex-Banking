import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';
import { Transaction } from '../types';

interface RecentTransactionsListProps {
  transactions: Transaction[];
  onSelectTransaction: (txn: Transaction) => void;
  onSeeAll?: () => void;
}

export function RecentTransactionsList({
  transactions,
  onSelectTransaction,
  onSeeAll,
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
    <View style={styles.container}>
      {transactions.map((txn, index) => {
        const isCredit = txn.direction === 'credit';
        const formattedAmount = formatAmount(txn.amount.amount);

        return (
          <Pressable
            key={txn.id || index}
            onPress={() => onSelectTransaction(txn)}
            style={({ pressed }) => [
              styles.txnRow,
              pressed && styles.txnRowPressed,
              index < transactions.length - 1 && styles.borderBottom,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`${txn.counterparty.name}, ${isCredit ? 'credit' : 'debit'} ${formattedAmount} rupees`}
          >
            {/* Left Square Icon Box */}
            <View
              style={[
                styles.iconBox,
                isCredit ? styles.iconBoxCredit : styles.iconBoxDebit,
              ]}
            >
              {isCredit ? (
                <ArrowDownLeft size={20} color="#10B981" strokeWidth={2.4} />
              ) : (
                <ArrowUpRight size={20} color="#EF4444" strokeWidth={2.4} />
              )}
            </View>

            {/* Middle Title & Subtitle */}
            <View style={styles.infoCol}>
              <Text style={styles.title} numberOfLines={1}>
                {txn.counterparty.name}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {txn.description}
              </Text>
            </View>

            {/* Right Formatted Amount */}
            <Text
              style={[
                styles.amount,
                isCredit ? styles.amountCredit : styles.amountDebit,
              ]}
            >
              {isCredit ? '+' : '-'} Rs {formattedAmount}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  txnRowPressed: {
    opacity: 0.75,
  },
  borderBottom: {
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  iconBoxCredit: {
    backgroundColor: '#062E20',
  },
  iconBoxDebit: {
    backgroundColor: '#361219',
  },
  infoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    marginBottom: 3,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  amountCredit: {
    color: '#10B981',
  },
  amountDebit: {
    color: '#EF4444',
  },
});
