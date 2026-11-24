import React from 'react';
import { View, Text, Pressable } from '@/tw';
import {
  ShoppingCart,
  Zap,
  ShoppingBag,
  Car,
  HeartPulse,
  Film,
  GraduationCap,
  ArrowUpRight,
  MoreHorizontal,
  Tag,
} from 'lucide-react-native';
import { CategoryItem } from '../types';

interface CategoryBreakdownRowProps {
  category: CategoryItem;
  onPressReclassify?: () => void;
}

export const CategoryBreakdownRow: React.FC<CategoryBreakdownRowProps> = ({
  category,
  onPressReclassify,
}) => {
  const getIcon = (key: string, color: string) => {
    const size = 16;
    switch (key) {
      case 'groceries':
        return <ShoppingCart size={size} color={color} />;
      case 'utilities':
        return <Zap size={size} color={color} />;
      case 'shopping':
        return <ShoppingBag size={size} color={color} />;
      case 'transport':
        return <Car size={size} color={color} />;
      case 'healthcare':
        return <HeartPulse size={size} color={color} />;
      case 'entertainment':
        return <Film size={size} color={color} />;
      case 'education':
        return <GraduationCap size={size} color={color} />;
      case 'transfers':
        return <ArrowUpRight size={size} color={color} />;
      default:
        return <MoreHorizontal size={size} color={color} />;
    }
  };

  const amountVal = parseFloat(category.amount.amount) || 0;
  const formattedAmount = amountVal.toLocaleString('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  const color = category.color || '#38BDF8';
  const shareNum = Math.min(100, Math.max(0, parseFloat(category.share) || 0));
  const shareDisplay = Math.round(shareNum);

  return (
    <View className="bg-[#142036]/60 border border-white/10 rounded-2xl p-3.5 mb-2.5 shadow-sm">
      <View className="flex-row items-center justify-between mb-2">
        {/* Left: Icon & Label */}
        <View className="flex-row items-center gap-3 flex-1 pr-2">
          <View
            style={{ backgroundColor: `${color}18`, borderColor: `${color}35` }}
            className="w-9 h-9 rounded-xl border items-center justify-center"
          >
            {getIcon(category.key, color)}
          </View>
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="text-xs font-bold text-white tracking-tight">
                {category.label}
              </Text>
              <Text className="text-[10px] text-[#94A3B8] font-semibold">
                ({shareDisplay}%)
              </Text>
            </View>
            <Text className="text-[11px] text-[#64748B] mt-0.5">
              {category.count} transactions this month
            </Text>
          </View>
        </View>

        {/* Right: Amount & Re-categorize button */}
        <View className="items-end gap-1">
          <Text
            className="text-sm font-bold text-white tracking-tight"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            Rs {formattedAmount}
          </Text>

          {onPressReclassify && (
            <Pressable
              onPress={onPressReclassify}
              accessibilityRole="button"
              accessibilityLabel={`Change category for ${category.label}`}
              className="flex-row items-center gap-1 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full active:bg-white/15"
            >
              <Tag size={10} color="#94A3B8" />
              <Text className="text-[9px] font-bold text-[#94A3B8]">
                Change
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Progress Bar */}
      <View className="w-full h-1.5 bg-[#090E17] rounded-full overflow-hidden">
        <View
          style={{
            width: `${shareNum}%`,
            backgroundColor: color,
          }}
          className="h-full rounded-full"
        />
      </View>
    </View>
  );
};
