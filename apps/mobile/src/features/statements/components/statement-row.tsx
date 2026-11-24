import React from 'react';
import { ActivityIndicator } from 'react-native';
import { View, Text, Pressable } from '@/tw';
import { FileText, AlertCircle, ArrowUpRight, CheckCircle2 } from 'lucide-react-native';
import { StatementItem } from '../types';

interface StatementRowProps {
  item: StatementItem;
  onRequest: (month: string) => void;
  onOpen: (item: StatementItem) => void;
  isProcessing?: boolean;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function StatementRow({
  item,
  onRequest,
  onOpen,
  isProcessing = false,
}: StatementRowProps) {
  const [yearStr, monthStr] = item.month.split('-');
  const monthIndex = parseInt(monthStr, 10) - 1;
  const monthName = MONTH_NAMES[monthIndex] || item.month;
  const displayTitle = `${monthName} ${yearStr}`;

  const renderStatusBadge = () => {
    if (isProcessing || item.status === 'queued' || item.status === 'generating') {
      return (
        <View className="flex-row items-center bg-cyan-950/60 border border-cyan-500/25 px-3 py-1.5 rounded-full">
          <ActivityIndicator size="small" color="#38BDF8" style={{ marginRight: 6 }} />
          <Text className="text-[12px] font-semibold text-[#38BDF8]">Preparing…</Text>
        </View>
      );
    }

    if (item.status === 'ready') {
      return (
        <Pressable
          onPress={() => onOpen(item)}
          className="flex-row items-center bg-[#062E20] border border-[#10B981]/30 px-3.5 py-1.5 rounded-full active:opacity-75"
          accessibilityRole="button"
          accessibilityLabel={`Open ${displayTitle} statement`}
        >
          <FileText size={14} color="#10B981" strokeWidth={2.4} />
          <Text className="text-[13px] font-bold text-[#10B981] ml-1.5">Open</Text>
        </Pressable>
      );
    }

    if (item.status === 'failed') {
      return (
        <Pressable
          onPress={() => onRequest(item.month)}
          className="flex-row items-center bg-[#361219] border border-[#EF4444]/30 px-3.5 py-1.5 rounded-full active:opacity-75"
          accessibilityRole="button"
          accessibilityLabel={`Retry ${displayTitle} statement`}
        >
          <AlertCircle size={14} color="#EF4444" strokeWidth={2.4} />
          <Text className="text-[13px] font-bold text-[#EF4444] ml-1.5">Retry</Text>
        </Pressable>
      );
    }

    // Default: 'available' to request
    return (
      <Pressable
        onPress={() => onRequest(item.month)}
        className="bg-slate-800/80 border border-white/10 px-3.5 py-1.5 rounded-full active:bg-slate-700/80"
        accessibilityRole="button"
        accessibilityLabel={`Request ${displayTitle} statement`}
      >
        <Text className="text-[13px] font-semibold text-slate-200">Request</Text>
      </Pressable>
    );
  };

  return (
    <View className="flex-row items-center justify-between py-4 px-4 bg-slate-900/40 rounded-2xl border border-white/[0.06] mb-2.5">
      <View className="flex-row items-center flex-1 pr-3">
        <View
          className={`w-10 h-10 rounded-xl items-center justify-center mr-3.5 ${
            item.status === 'ready'
              ? 'bg-[#062E20]/70'
              : 'bg-slate-800/80'
          }`}
        >
          <FileText
            size={18}
            color={item.status === 'ready' ? '#10B981' : '#94A3B8'}
            strokeWidth={2}
          />
        </View>

        <View className="flex-1">
          <Text className="text-[15px] font-bold text-white tracking-tight">
            {displayTitle}
          </Text>
          <Text className="text-[12px] font-medium text-slate-400 mt-0.5">
            {item.status === 'ready'
              ? 'Official Bank Record · PDF'
              : 'Monthly e-Statement'}
          </Text>
        </View>
      </View>

      {renderStatusBadge()}
    </View>
  );
}
