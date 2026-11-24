import React from 'react';
import { View, Text, Pressable } from '@/tw';
import {
  Zap,
  Flame,
  Droplet,
  Wifi,
  Phone,
  Smartphone,
  GraduationCap,
  Landmark,
  Grid,
} from 'lucide-react-native';
import { BillerCategory } from '../types';

interface BillerCategoryGridProps {
  categories: BillerCategory[];
  selectedCategoryId?: string;
  onSelectCategory: (category: BillerCategory) => void;
}

export const BillerCategoryGrid: React.FC<BillerCategoryGridProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
}) => {
  const getCategoryIcon = (iconKey: string, isSelected: boolean) => {
    const size = 20;
    const color = isSelected ? '#F59E0B' : '#38BDF8';

    switch (iconKey) {
      case 'zap':
        return <Zap size={size} color={color} />;
      case 'flame':
        return <Flame size={size} color={color} />;
      case 'droplet':
        return <Droplet size={size} color={color} />;
      case 'wifi':
        return <Wifi size={size} color={color} />;
      case 'phone':
        return <Phone size={size} color={color} />;
      case 'smartphone':
        return <Smartphone size={size} color={color} />;
      case 'graduation-cap':
        return <GraduationCap size={size} color={color} />;
      case 'landmark':
        return <Landmark size={size} color={color} />;
      case 'grid':
      default:
        return <Grid size={size} color={color} />;
    }
  };

  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between mb-2 px-1">
        <Text className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
          Biller Categories
        </Text>
        <Text className="text-[11px] font-semibold text-[#38BDF8]">
          500+ Billers
        </Text>
      </View>

      <View className="flex-row flex-wrap -mx-1">
        {categories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;
          return (
            <View key={cat.id} className="w-1/3 p-1">
              <Pressable
                onPress={() => onSelectCategory(cat)}
                accessibilityRole="button"
                accessibilityLabel={`${cat.name} category`}
                style={({ pressed }) => [
                  {
                    opacity: pressed ? 0.85 : 1,
                    ...(pressed ? { transform: [{ scale: 0.97 }] } : {}),
                  },
                ]}
                className={`p-3 rounded-xl border items-center justify-center min-h-[82px] ${
                  isSelected
                    ? 'bg-[#1E293B] border-[#F59E0B]/50'
                    : 'bg-[#142036]/70 border-white/5 active:bg-[#1E293B]'
                }`}
              >
                <View
                  className={`w-9 h-9 rounded-lg items-center justify-center mb-1.5 ${
                    isSelected ? 'bg-[#F59E0B]/15' : 'bg-[#38BDF8]/10'
                  }`}
                >
                  {getCategoryIcon(cat.iconKey, isSelected)}
                </View>
                <Text
                  numberOfLines={2}
                  className={`text-[11px] font-semibold text-center ${
                    isSelected ? 'text-[#F59E0B]' : 'text-[#E2E8F0]'
                  }`}
                >
                  {cat.name}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
};
