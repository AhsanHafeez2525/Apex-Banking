import React from 'react';
import { View, Text, Pressable } from '@/tw';
import { ChevronRight, Clock, ShieldCheck } from 'lucide-react-native';
import { Beneficiary } from '../types';

interface BeneficiaryRowProps {
  beneficiary: Beneficiary;
  onPress: () => void;
  onLongPress?: () => void;
}

export const BeneficiaryRow: React.FC<BeneficiaryRowProps> = ({
  beneficiary,
  onPress,
  onLongPress,
}) => {
  const initials = beneficiary.title
    ? beneficiary.title
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : beneficiary.nickname.slice(0, 2).toUpperCase();

  const isCooling = beneficiary.status === 'cooling';
  const railUpper = beneficiary.rail.toUpperCase();

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      className="flex-row items-center justify-between p-3.5 mb-2.5 rounded-xl bg-[rgba(20,32,54,0.70)] border border-white/10 active:opacity-75"
    >
      <View className="flex-row items-center flex-1 mr-2">
        {/* Avatar with gradient tone */}
        <View className="w-10 h-10 rounded-full bg-[#0284C7] items-center justify-center mr-3 border border-sky-400/30">
          <Text className="text-white font-bold text-xs">{initials}</Text>
        </View>

        <View className="flex-1">
          <View className="flex-row items-center gap-1.5 flex-wrap">
            <Text className="text-white font-semibold text-sm mr-1" numberOfLines={1}>
              {beneficiary.nickname}
            </Text>
            {/* Rail tag */}
            <View className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/30">
              <Text className="text-[#38BDF8] text-[10px] font-bold">{railUpper}</Text>
            </View>
          </View>

          <Text className="text-slate-400 text-xs mt-0.5" numberOfLines={1}>
            {beneficiary.bankName ? `${beneficiary.bankName} · ` : ''}
            {beneficiary.maskedAccount}
          </Text>

          {/* Cooling-Off Badge (DI-14, DI-26, TRF-7) */}
          {isCooling && (
            <View className="flex-row items-center mt-1.5 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 self-start">
              <Clock size={11} color="#F59E0B" strokeWidth={2.2} />
              <Text className="text-[#F59E0B] text-[10px] font-semibold ml-1">
                New Payee · Max Rs 25k limit
              </Text>
            </View>
          )}
        </View>
      </View>

      <ChevronRight size={18} color="#94A3B8" />
    </Pressable>
  );
};
