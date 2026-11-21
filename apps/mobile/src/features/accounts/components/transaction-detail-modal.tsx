import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Copy,
  Receipt,
  Share2,
  X,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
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
      <View style={styles.overlay}>
        <Pressable style={styles.dismissArea} onPress={onClose} />

        <SafeAreaView style={styles.sheetContainer}>
          {/* Top Drag Indicator */}
          <View style={styles.dragHandle} />

          {/* Close Button */}
          <View style={styles.headerRow}>
            <Text style={styles.sheetTitle}>Transaction Details</Text>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={10}>
              <X size={20} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Amount Hero */}
          <View style={styles.amountCard}>
            <View
              style={[
                styles.iconBox,
                isCredit ? styles.iconBoxCredit : styles.iconBoxDebit,
              ]}
            >
              {isCredit ? (
                <ArrowDownLeft size={28} color="#10B981" />
              ) : (
                <ArrowUpRight size={28} color="#EF4444" />
              )}
            </View>

            <Text
              style={[
                styles.amountText,
                isCredit ? styles.amountCredit : styles.amountDebit,
              ]}
            >
              {isCredit ? '+' : '-'} Rs {amountFormatted}
            </Text>

            <Text style={styles.counterpartyText}>
              {transaction.counterparty.name}
            </Text>

            <View style={styles.statusChip}>
              <CheckCircle2 size={12} color="#10B981" />
              <Text style={styles.statusChipText}>Completed & Verified</Text>
            </View>
          </View>

          {/* Detail Metadata Rows */}
          <View style={styles.detailsGroup}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Payment Rail</Text>
              <Text style={styles.detailValue}>
                {transaction.rail.toUpperCase()}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Category</Text>
              <Text style={styles.detailValue}>
                {transaction.category.label}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Network Ref (RRN)</Text>
              <Text style={styles.detailValueMono}>602614857302</Text>
            </View>

            {transaction.counterparty.consumerNumber && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Consumer Number</Text>
                <Text style={styles.detailValue}>
                  {transaction.counterparty.consumerNumber}
                </Text>
              </View>
            )}

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Timestamp</Text>
              <Text style={styles.detailValue}>{transaction.description}</Text>
            </View>
          </View>

          {/* Share Receipt Button */}
          <Pressable
            onPress={handleShareReceipt}
            style={({ pressed }) => [
              styles.shareBtn,
              pressed && { opacity: 0.8 },
            ]}
          >
            <Share2 size={18} color="#080D1A" />
            <Text style={styles.shareBtnText}>Share Official Receipt</Text>
          </Pressable>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.70)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: '#0A1220',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    maxHeight: '80%',
  },
  dragHandle: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  amountCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(20, 32, 54, 0.60)',
    borderRadius: 18,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: 18,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  iconBoxCredit: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  iconBoxDebit: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  amountText: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  amountCredit: {
    color: '#10B981',
  },
  amountDebit: {
    color: '#EF4444',
  },
  counterpartyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 4,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 10,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
  },
  detailsGroup: {
    backgroundColor: 'rgba(20, 32, 54, 0.40)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  detailLabel: {
    fontSize: 13,
    color: '#94A3B8',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  detailValueMono: {
    fontSize: 13,
    fontWeight: '600',
    color: '#38BDF8',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  shareBtn: {
    backgroundColor: '#38BDF8',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  shareBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#080D1A',
  },
});
