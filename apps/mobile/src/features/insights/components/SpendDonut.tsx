import React from 'react';
import { View, Text } from '@/tw';
import Svg, { Circle, G } from 'react-native-svg';
import { CategoryItem } from '../types';

interface SpendDonutProps {
  categories: CategoryItem[];
  totalAmount: string;
  currency?: string;
  size?: number;
}

const DEFAULT_COLORS = ['#F59E0B', '#38BDF8', '#818CF8', '#10B981', '#94A3B8', '#EC4899'];

export const SpendDonut: React.FC<SpendDonutProps> = ({
  categories,
  totalAmount,
  currency = 'Rs',
  size = 186,
}) => {
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Compute accumulated stroke dashes
  let currentOffset = 0;
  const slices = categories.map((cat, idx) => {
    const share = Math.max(0, parseFloat(cat.share) || 0);
    const strokeDasharray = `${(share / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -currentOffset;
    currentOffset += (share / 100) * circumference;
    const color = cat.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

    return {
      key: cat.key,
      color,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const a11ySummary = `Spending breakdown by category: ${categories
    .map((c) => `${c.label} ${c.share} percent`)
    .join(', ')}`;

  const formattedAmount = (parseFloat(totalAmount) || 0).toLocaleString('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  return (
    <View
      className="items-center justify-center my-3"
      accessible={true}
      accessibilityRole="image"
      accessibilityLabel={a11ySummary}
    >
      <View style={{ width: size, height: size }} className="items-center justify-center relative">
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            {/* Background Ring */}
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth={strokeWidth}
              fill="none"
            />
            {/* Segment Slices */}
            {slices.map((slice) => (
              <Circle
                key={slice.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={slice.color}
                strokeWidth={strokeWidth}
                strokeDasharray={slice.strokeDasharray}
                strokeDashoffset={slice.strokeDashoffset}
                strokeLinecap="round"
                fill="none"
              />
            ))}
          </G>
        </Svg>

        {/* Center Label Display with zero overlap and clean vertical hierarchy */}
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center px-2"
        >
          {/* Top Label */}
          <Text className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-widest text-center leading-4">
            TOTAL SPENT
          </Text>

          {/* Amount Row: Explicitly separated and baseline aligned with distinct line-height */}
          <View className="flex-row items-baseline justify-center gap-1.5 my-1.5">
            <Text className="text-xs font-bold text-[#94A3B8] leading-4">
              {currency}
            </Text>
            <Text
              className="text-[22px] font-extrabold text-white tracking-tight leading-7"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formattedAmount}
            </Text>
          </View>

          {/* Bottom Categories Count */}
          <Text className="text-[10px] text-[#38BDF8] font-bold uppercase tracking-wider text-center leading-4">
            {categories.length} Categories
          </Text>
        </View>
      </View>
    </View>
  );
};
