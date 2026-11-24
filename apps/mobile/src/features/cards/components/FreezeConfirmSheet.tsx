import React from 'react';
import { Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable } from '@/tw';
import { Lock, X, AlertTriangle } from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';

interface FreezeConfirmSheetProps {
  visible: boolean;
  last4: string;
  loading?: boolean;
  onClose: () => void;
  onConfirmFreeze: () => void;
}

export const FreezeConfirmSheet: React.FC<FreezeConfirmSheetProps> = ({
  visible,
  last4,
  loading = false,
  onClose,
  onConfirmFreeze,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/80 justify-end">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          className="bg-[#0B132B] rounded-t-3xl border-t border-white/10 p-5"
        >
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-white/10 mb-4">
            <View className="flex-row items-center gap-2.5">
              <View className="w-10 h-10 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 items-center justify-center">
                <Lock size={20} color="#F59E0B" />
              </View>
              <View>
                <Text className="text-base font-extrabold text-white">
                  Freeze Card •••• {last4}?
                </Text>
                <Text className="text-xs text-[#94A3B8]">
                  Instant security protection (CRD-2)
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cancel freeze"
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
            >
              <X size={18} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Warning / Explainer Info Card */}
          <View className="bg-[#142036]/70 border border-white/10 rounded-xl p-3.5 mb-5 flex-row items-start gap-2.5">
            <AlertTriangle size={16} color="#F59E0B" className="mt-0.5" />
            <Text className="text-xs text-[#CBD5E1] flex-1" style={{ lineHeight: 18 }}>
              Freezing takes effect at the processor within 5 seconds. All in-store POS payments, online purchases, and ATM cash withdrawals will be blocked immediately. You can unfreeze anytime with biometric verification.
            </Text>
          </View>

          {/* Action CTAs: NO ARROW ICONS */}
          <View className="gap-3">
            <GradientButton
              title="FREEZE CARD"
              onPress={onConfirmFreeze}
              loading={loading}
              loadingText="FREEZING..."
              height={52}
              borderRadius={16}
            />

            <Pressable
              onPress={onClose}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Keep card active"
              className="py-3 items-center justify-center rounded-xl bg-white/5 border border-white/10 active:bg-white/10"
            >
              <Text className="text-sm font-bold text-[#94A3B8]">
                KEEP ACTIVE
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
