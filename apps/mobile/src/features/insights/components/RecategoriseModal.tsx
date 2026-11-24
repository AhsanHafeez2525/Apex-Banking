import React, { useState } from 'react';
import { Modal, ScrollView } from 'react-native';
import { View, Text, Pressable } from '@/tw';
import { X, Check, Tag } from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';
import { InsightCategoryMeta } from '../types';

interface RecategoriseModalProps {
  visible: boolean;
  categories: InsightCategoryMeta[];
  currentCategoryKey?: string;
  merchantName?: string;
  loading?: boolean;
  onClose: () => void;
  onSave: (categoryKey: string, applyToMerchant: boolean) => void;
}

export const RecategoriseModal: React.FC<RecategoriseModalProps> = ({
  visible,
  categories,
  currentCategoryKey,
  merchantName = 'this merchant',
  loading = false,
  onClose,
  onSave,
}) => {
  const [selectedKey, setSelectedKey] = useState(currentCategoryKey || 'groceries');
  const [applyToMerchant, setApplyToMerchant] = useState(true);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/75 justify-end">
        <View className="bg-[#0D1526] border-t border-white/10 rounded-t-3xl p-5 max-h-[85%]">
          {/* Header */}
          <View className="flex-row items-center justify-between pb-4 border-b border-white/10 mb-4">
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 items-center justify-center">
                <Tag size={18} color="#F59E0B" />
              </View>
              <View>
                <Text className="text-base font-bold text-white">
                  Change Category
                </Text>
                <Text className="text-xs text-[#94A3B8]">
                  For {merchantName}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close dialog"
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
            >
              <X size={18} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Categories List */}
          <ScrollView className="mb-4" showsVerticalScrollIndicator={false}>
            {categories.map((cat) => {
              const isSelected = selectedKey === cat.key;
              return (
                <Pressable
                  key={cat.key}
                  onPress={() => setSelectedKey(cat.key)}
                  className={`flex-row items-center justify-between p-3.5 rounded-xl border mb-2 ${
                    isSelected
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8]'
                      : 'bg-[#142036]/60 border-white/10'
                  }`}
                >
                  <View className="flex-row items-center gap-3">
                    <View
                      style={{ backgroundColor: cat.color }}
                      className="w-3 h-3 rounded-full"
                    />
                    <Text
                      className={`text-xs font-bold ${
                        isSelected ? 'text-white' : 'text-[#CBD5E1]'
                      }`}
                    >
                      {cat.label}
                    </Text>
                  </View>

                  {isSelected && (
                    <View className="w-5 h-5 rounded-full bg-[#38BDF8] items-center justify-center">
                      <Check size={12} color="#090E17" strokeWidth={3} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Remember For Merchant Toggle */}
          <Pressable
            onPress={() => setApplyToMerchant(!applyToMerchant)}
            className="flex-row items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10 mb-4"
          >
            <View
              className={`w-5 h-5 rounded-md items-center justify-center border ${
                applyToMerchant
                  ? 'bg-[#10B981] border-[#10B981]'
                  : 'bg-transparent border-white/30'
              }`}
            >
              {applyToMerchant && <Check size={12} color="#090E17" strokeWidth={3} />}
            </View>
            <View className="flex-1">
              <Text className="text-xs font-bold text-white">
                Always use this category for {merchantName}
              </Text>
              <Text className="text-[10px] text-[#94A3B8]">
                Future transactions will automatically follow this rule (INS-1)
              </Text>
            </View>
          </Pressable>

          {/* Action CTAs: NO ARROW ICONS */}
          <View className="gap-2.5">
            <GradientButton
              title="SAVE CATEGORY"
              onPress={() => onSave(selectedKey, applyToMerchant)}
              loading={loading}
              height={50}
              borderRadius={14}
            />

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="py-3 items-center justify-center rounded-xl bg-white/5 border border-white/10"
            >
              <Text className="text-xs font-bold text-[#94A3B8]">
                CANCEL
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
