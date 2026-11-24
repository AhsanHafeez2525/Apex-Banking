import React from 'react';
import { View, Text } from '@/tw';
import { Gauge } from 'lucide-react-native';
import { LimitsData } from '../types';

interface DynamicLimitMeterProps {
  limits: LimitsData | null;
  currentAmount?: number;
}

export const DynamicLimitMeter: React.FC<DynamicLimitMeterProps> = ({
  limits,
  currentAmount = 0,
}) => {
  if (!limits) {
    return (
      <View className="p-3 rounded-xl bg-[rgba(20,32,54,0.65)] border border-white/5 mb-4 animate-pulse">
        <Text className="text-slate-400 text-xs">Loading real-time regulatory limits...</Text>
      </View>
    );
  }

  const total = parseFloat(limits.daily.total) || 500000;
  const used = parseFloat(limits.daily.used) || 120000;
  const remaining = Math.max(0, parseFloat(limits.daily.remaining) - currentAmount);

  const percentUsed = Math.min(100, Math.round(((used + currentAmount) / total) * 100));

  const formatRs = (num: number) => {
    return `Rs ${num.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <View className="p-3.5 rounded-xl bg-[rgba(20,32,54,0.70)] border border-white/10 mb-4">
      <View className="flex-row items-center justify-between mb-1.5">
        <View className="flex-row items-center">
          <Gauge size={14} color="#38BDF8" />
          <Text className="text-slate-300 text-xs font-semibold ml-1.5">
            Daily Transfer Limit Quota (DI-32)
          </Text>
        </View>
        <Text className="text-[#38BDF8] text-xs font-bold font-mono">
          {percentUsed}% Used
        </Text>
      </View>

      <Text className="text-white text-xs font-medium">
        You can send <Text className="text-[#38BDF8] font-bold font-mono">{formatRs(remaining)}</Text> more today.
      </Text>

      {/* Progress Bar */}
      <View className="w-full h-2 rounded-full bg-slate-800/80 mt-2.5 overflow-hidden">
        <View
          style={{ width: `${percentUsed}%` }}
          className={`h-full rounded-full ${
            percentUsed > 85
              ? 'bg-[#EF4444]'
              : percentUsed > 60
              ? 'bg-[#F59E0B]'
              : 'bg-[#38BDF8]'
          }`}
        />
      </View>

      <View className="flex-row justify-between items-center mt-1.5">
        <Text className="text-slate-500 text-[10px] font-mono">
          Used: {formatRs(used + currentAmount)}
        </Text>
        <Text className="text-slate-500 text-[10px] font-mono">
          Total: {formatRs(total)}
        </Text>
      </View>
    </View>
  );
};
