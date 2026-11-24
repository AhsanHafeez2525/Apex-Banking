import React from 'react';
import { View, Text, Pressable } from '@/tw';
import { Sliders, Banknote, Store, Laptop } from 'lucide-react-native';
import { CardControls } from '../types';

interface SpendingLimitsCardProps {
  controls: CardControls;
  onOpenLimitEditor: () => void;
  disabled?: boolean;
}

export const SpendingLimitsCard: React.FC<SpendingLimitsCardProps> = ({
  controls,
  onOpenLimitEditor,
  disabled = false,
}) => {
  const formatAmount = (numStr: string) => {
    const val = parseFloat(numStr) || 0;
    return val.toLocaleString('en-PK', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  };

  const atmCurrent = parseFloat(controls.limits.atm.amount.amount) || 0;
  const atmMax = parseFloat(controls.limits.atm.max.amount) || 200000;
  const atmPercent = Math.min(100, Math.round((atmCurrent / atmMax) * 100));

  const posCurrent = parseFloat(controls.limits.pos.amount.amount) || 0;
  const posMax = parseFloat(controls.limits.pos.max.amount) || 500000;
  const posPercent = Math.min(100, Math.round((posCurrent / posMax) * 100));

  const ecomCurrent = parseFloat(controls.limits.ecommerce.amount.amount) || 0;
  const ecomMax = parseFloat(controls.limits.ecommerce.max.amount) || 200000;
  const ecomPercent = Math.min(100, Math.round((ecomCurrent / ecomMax) * 100));

  return (
    <View className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-4 shadow-lg">
      {/* Header Row */}
      <View className="flex-row items-center justify-between mb-3.5">
        <View>
          <Text className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">
            SPENDING LIMITS (DAILY)
          </Text>
          <Text className="text-[10px] text-[#64748B] mt-0.5">
            Configured within SBP bank maximums (DI-32)
          </Text>
        </View>

        <Pressable
          onPress={onOpenLimitEditor}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Adjust daily spending limits"
          className="bg-white/10 border border-white/15 px-3 py-1.5 rounded-lg active:bg-white/20 flex-row items-center gap-1.5"
        >
          <Sliders size={13} color="#38BDF8" />
          <Text className="text-xs font-bold text-[#38BDF8]">
            ADJUST
          </Text>
        </Pressable>
      </View>

      {/* 1. ATM Cash Limit */}
      <View className="mb-3.5 pb-3 border-b border-white/5">
        <View className="flex-row items-center justify-between mb-1.5">
          <View className="flex-row items-center gap-2">
            <Banknote size={15} color="#F59E0B" />
            <Text className="text-xs font-bold text-white">
              Daily ATM Cash Limit
            </Text>
          </View>
          <Text className="text-xs font-extrabold text-white">
            Rs {formatAmount(controls.limits.atm.amount.amount)}
          </Text>
        </View>

        <View className="w-full h-1.5 bg-[#090E17] rounded-full overflow-hidden mb-1">
          <View
            style={{ width: `${atmPercent}%` }}
            className="h-full bg-[#F59E0B] rounded-full"
          />
        </View>

        <View className="flex-row justify-between text-[10px]">
          <Text className="text-[10px] text-[#94A3B8]">
            {atmPercent}% of max
          </Text>
          <Text className="text-[10px] text-[#64748B]">
            Bank Max: Rs {formatAmount(controls.limits.atm.max.amount)}
          </Text>
        </View>
      </View>

      {/* 2. POS Store Spending Limit (DI-18) */}
      <View className="mb-3.5 pb-3 border-b border-white/5">
        <View className="flex-row items-center justify-between mb-1.5">
          <View className="flex-row items-center gap-2">
            <Store size={15} color="#38BDF8" />
            <View>
              <Text className="text-xs font-bold text-white">
                Daily POS Store Spending
              </Text>
            </View>
          </View>
          <Text className="text-xs font-extrabold text-[#38BDF8]">
            Rs {formatAmount(controls.limits.pos.amount.amount)} (Adjustable)
          </Text>
        </View>

        <View className="w-full h-1.5 bg-[#090E17] rounded-full overflow-hidden mb-1">
          <View
            style={{ width: `${posPercent}%` }}
            className="h-full bg-[#38BDF8] rounded-full"
          />
        </View>

        <View className="flex-row justify-between text-[10px]">
          <Text className="text-[10px] text-[#94A3B8]">
            {posPercent}% of max
          </Text>
          <Text className="text-[10px] text-[#64748B]">
            Bank Max: Rs {formatAmount(controls.limits.pos.max.amount)}
          </Text>
        </View>
      </View>

      {/* 3. E-Commerce Online Limit */}
      <View>
        <View className="flex-row items-center justify-between mb-1.5">
          <View className="flex-row items-center gap-2">
            <Laptop size={15} color="#10B981" />
            <Text className="text-xs font-bold text-white">
              E-Commerce Limit
            </Text>
          </View>
          <Text className="text-xs font-extrabold text-white">
            Rs {formatAmount(controls.limits.ecommerce.amount.amount)}
          </Text>
        </View>

        <View className="w-full h-1.5 bg-[#090E17] rounded-full overflow-hidden mb-1">
          <View
            style={{ width: `${ecomPercent}%` }}
            className="h-full bg-[#10B981] rounded-full"
          />
        </View>

        <View className="flex-row justify-between text-[10px]">
          <Text className="text-[10px] text-[#94A3B8]">
            {ecomPercent}% of max
          </Text>
          <Text className="text-[10px] text-[#64748B]">
            Bank Max: Rs {formatAmount(controls.limits.ecommerce.max.amount)}
          </Text>
        </View>
      </View>
    </View>
  );
};
