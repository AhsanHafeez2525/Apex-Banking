import React from 'react';
import { View, Text, Pressable } from '@/tw';

interface CardPreviewBannerProps {
  cardName?: string;
  cardNumberMasked?: string;
  status?: string;
  onPress?: () => void;
}

export function CardPreviewBanner({
  cardName = 'Apex Titanium Debit',
  cardNumberMasked = '•••• 4829 (Physical Card)',
  status = 'ACTIVE',
  onPress,
}: CardPreviewBannerProps) {
  return (
    <Pressable
      onPress={onPress}
      className="bg-[#0C1425] rounded-2xl px-4 py-3.5 border border-white/[0.08] flex-row justify-between items-center my-2.5 active:opacity-85 shadow-sm shadow-black"
      accessibilityRole="button"
      accessibilityLabel={`${cardName}, ${cardNumberMasked}, ${status}`}
    >
      {/* Left side info */}
      <View className="flex-1">
        <View className="flex-row items-center gap-2 mb-1">
          <Text className="text-[15px] font-bold text-white tracking-tight">{cardName}</Text>
          <View className="bg-[#0284C7]/20 px-1.5 py-0.5 rounded-md border border-[#38BDF8]/40">
            <Text className="text-[10px] font-extrabold text-[#38BDF8] tracking-wider">1LINK</Text>
          </View>
        </View>
        <Text className="text-[13px] font-medium text-slate-400">{cardNumberMasked}</Text>
      </View>

      {/* Right side active pill */}
      <View className="bg-[#10B981]/[0.12] px-2.5 py-1 rounded-full border border-[#10B981]/35">
        <Text className="text-[11px] font-bold text-[#10B981] tracking-wider">{status}</Text>
      </View>
    </Pressable>
  );
}
