import React from 'react';
import { View, Text } from '@/tw';
import { CategoryItem } from '../types';

interface SpendSegmentBarProps {
  categories: CategoryItem[];
}

const DEFAULT_COLORS = ['#F59E0B', '#38BDF8', '#818CF8', '#10B981', '#94A3B8'];

export const SpendSegmentBar: React.FC<SpendSegmentBarProps> = ({ categories }) => {
  return (
    <View className="mb-3">
      {/* Visual Proportional Segmented Bar per Screen 39 */}
      <View className="flex-row h-2.5 rounded-full overflow-hidden gap-1 mb-2.5 bg-[#090E17] p-0.5 border border-white/5">
        {categories.map((cat, idx) => {
          const share = Math.max(3, Math.round(parseFloat(cat.share) || 0));
          const color = cat.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
          return (
            <View
              key={cat.key}
              style={{
                width: `${share}%`,
                backgroundColor: color,
              }}
              className="h-full rounded-full"
            />
          );
        })}
      </View>

      {/* Segment Legend row with crisp typography & tabular numbers */}
      <View className="flex-row flex-wrap items-center justify-between px-1">
        {categories.slice(0, 4).map((cat, idx) => {
          const color = cat.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
          const pct = Math.round(parseFloat(cat.share) || 0);
          return (
            <View key={cat.key} className="flex-row items-center gap-1.5 mb-1">
              <View style={{ backgroundColor: color }} className="w-2 h-2 rounded-full" />
              <Text className="text-[11px] text-[#CBD5E1] font-medium">
                {cat.label.split(' ')[0]}{' '}
                <Text
                  className="font-bold text-white"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {pct}%
                </Text>
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};
