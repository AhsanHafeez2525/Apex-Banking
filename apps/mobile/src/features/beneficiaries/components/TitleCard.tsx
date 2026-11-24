import React from 'react';
import { View, Text } from '@/tw';
import { CheckCircle2, ShieldCheck } from 'lucide-react-native';

interface TitleCardProps {
  title: string;
  bankName: string;
  maskedAccount: string;
  rail?: string;
}

export const TitleCard: React.FC<TitleCardProps> = ({
  title,
  bankName,
  maskedAccount,
  rail,
}) => {
  const initials = title
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <View className="bg-[rgba(20,32,54,0.70)] border border-white/10 rounded-2xl p-4 mb-3">
      <View className="flex-row items-center gap-3">
        {/* Avatar badge */}
        <View className="w-11 h-11 rounded-full bg-[#0284C7] items-center justify-center border border-sky-400/40">
          <Text className="text-white font-black text-sm">{initials}</Text>
        </View>

        <View className="flex-1">
          <Text className="text-white font-bold text-sm tracking-tight" numberOfLines={1}>
            {title.toUpperCase()}
          </Text>
          <Text className="text-slate-400 text-xs mt-0.5" numberOfLines={1}>
            {bankName} · {rail ? `${rail.toUpperCase()}: ` : ''}{maskedAccount}
          </Text>
        </View>
      </View>

      {/* Verification footer bar */}
      <View className="flex-row justify-between items-center mt-3 pt-3 border-t border-white/5">
        <View className="flex-row items-center px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30">
          <CheckCircle2 size={12} color="#10B981" strokeWidth={2.5} />
          <Text className="text-[#10B981] text-[11px] font-bold ml-1.5">
            NAME VERIFIED
          </Text>
        </View>

        <View className="flex-row items-center">
          <ShieldCheck size={12} color="#38BDF8" strokeWidth={2} />
          <Text className="text-[#38BDF8] text-[11px] font-medium ml-1">
            SBP Directory Verified
          </Text>
        </View>
      </View>
    </View>
  );
};
