import React, { useState } from 'react';
import { Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable } from '@/tw';
import { ShieldAlert, AlertTriangle, X, CheckCircle2, Truck, MapPin } from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';
import { biometricService } from '@/services/biometric-service';
import { CardReplacement } from '../types';

interface ReportLostModalProps {
  visible: boolean;
  last4: string;
  loading?: boolean;
  onClose: () => void;
  onSubmitReport: (reason: 'lost' | 'stolen' | 'damaged') => Promise<CardReplacement | null>;
}

export const ReportLostModal: React.FC<ReportLostModalProps> = ({
  visible,
  last4,
  loading = false,
  onClose,
  onSubmitReport,
}) => {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<'lost' | 'stolen' | 'damaged'>('lost');
  const [completedReplacement, setCompletedReplacement] = useState<CardReplacement | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleBlockAndReplace = async () => {
    setErrorMsg('');
    const authRes = await biometricService.authenticate(
      `Confirm permanent termination of card ending ${last4}`,
    );
    if (!authRes.success) {
      setErrorMsg(authRes.error || 'Biometric authorization required to block card');
      return;
    }

    try {
      const rep = await onSubmitReport(reason);
      if (rep) {
        setCompletedReplacement(rep);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to report card lost.');
    }
  };

  const handleDone = () => {
    setCompletedReplacement(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/85 justify-end">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          className="bg-[#0B132B] rounded-t-3xl border-t border-white/10 p-5"
        >
          {completedReplacement ? (
            /* Result Screen */
            <View className="items-center py-4">
              <View className="w-16 h-16 rounded-full bg-[#10B981]/15 border border-[#10B981]/40 items-center justify-center mb-3">
                <CheckCircle2 size={32} color="#10B981" />
              </View>

              <Text className="text-xl font-black text-white text-center mb-1">
                Card Permanently Blocked
              </Text>
              <Text className="text-xs text-[#94A3B8] text-center mb-5 max-w-[280px]">
                Card •••• {last4} has been permanently blocked. A new replacement card has been ordered.
              </Text>

              {/* Replacement Details Card */}
              <View className="w-full bg-[#142036]/80 border border-white/10 rounded-2xl p-4 mb-5">
                <View className="flex-row items-center justify-between pb-3 border-b border-white/10 mb-3">
                  <Text className="text-xs font-semibold text-[#94A3B8]">
                    Tracking Reference
                  </Text>
                  <Text className="text-xs font-mono font-bold text-[#38BDF8]">
                    {completedReplacement.reference}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between pb-3 border-b border-white/10 mb-3">
                  <Text className="text-xs font-semibold text-[#94A3B8]">
                    Replacement Status
                  </Text>
                  <View className="bg-[#F59E0B]/20 border border-[#F59E0B]/40 px-2.5 py-0.5 rounded">
                    <Text className="text-[10px] font-bold text-[#F59E0B] uppercase">
                      {completedReplacement.status}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-start gap-2 pt-1">
                  <Truck size={15} color="#38BDF8" className="mt-0.5" />
                  <View className="flex-1">
                    <Text className="text-xs font-bold text-white">
                      Estimated Dispatch: {completedReplacement.etaDays || 5} Business Days
                    </Text>
                    <Text className="text-[11px] text-[#94A3B8] mt-0.5">
                      Delivering to: {completedReplacement.deliveryAddress || 'Registered Home Address'}
                    </Text>
                  </View>
                </View>
              </View>

              <View className="w-full">
                <GradientButton
                  title="DONE"
                  onPress={handleDone}
                  height={52}
                  borderRadius={16}
                />
              </View>
            </View>
          ) : (
            /* Step 1: Confirmation Form */
            <View>
              {/* Header */}
              <View className="flex-row items-center justify-between pb-3 border-b border-white/10 mb-4">
                <View className="flex-row items-center gap-2.5">
                  <View className="w-10 h-10 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/30 items-center justify-center">
                    <ShieldAlert size={20} color="#EF4444" />
                  </View>
                  <View>
                    <Text className="text-base font-extrabold text-white">
                      Report Card Lost or Stolen
                    </Text>
                    <Text className="text-xs text-[#94A3B8]">
                      Permanent block & replacement (CRD-5)
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Close report dialog"
                  className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
                >
                  <X size={18} color="#94A3B8" />
                </Pressable>
              </View>

              {/* Danger Warning Banner */}
              <View className="bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl p-3.5 mb-4 flex-row items-start gap-2.5">
                <AlertTriangle size={16} color="#EF4444" className="mt-0.5" />
                <View className="flex-1">
                  <Text className="text-xs font-bold text-[#EF4444] mb-0.5">
                    Irreversible Action
                  </Text>
                  <Text className="text-xs text-[#FCA5A5]" style={{ lineHeight: 18 }}>
                    This permanently blocks card •••• {last4}. This cannot be undone. A replacement Apex Titanium card will be automatically ordered.
                  </Text>
                </View>
              </View>

              {/* Reason Selector */}
              <View className="mb-4">
                <Text className="text-xs font-bold text-[#CBD5E1] uppercase tracking-wider mb-2">
                  Select Reason
                </Text>
                <View className="flex-row gap-2">
                  {(['lost', 'stolen', 'damaged'] as const).map((r) => {
                    const isSelected = reason === r;
                    return (
                      <Pressable
                        key={r}
                        onPress={() => setReason(r)}
                        className={`flex-1 py-2.5 rounded-xl border items-center justify-center ${
                          isSelected
                            ? 'bg-[#EF4444]/20 border-[#EF4444]'
                            : 'bg-white/5 border-white/10'
                        }`}
                      >
                        <Text
                          className={`text-xs font-bold capitalize ${
                            isSelected ? 'text-[#EF4444]' : 'text-[#94A3B8]'
                          }`}
                        >
                          {r}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Delivery Address Confirmation */}
              <View className="bg-[#142036]/60 border border-white/10 rounded-xl p-3 mb-4 flex-row items-start gap-2">
                <MapPin size={15} color="#38BDF8" className="mt-0.5" />
                <View className="flex-1">
                  <Text className="text-[11px] font-bold text-white mb-0.5">
                    Replacement Delivery Address
                  </Text>
                  <Text className="text-xs text-[#94A3B8]">
                    House 42, Street 7, F-8/3, Islamabad (Registered Address)
                  </Text>
                </View>
              </View>

              {errorMsg ? (
                <View className="mb-4 p-3 bg-[#EF4444]/15 border border-[#EF4444]/30 rounded-xl">
                  <Text className="text-xs text-[#EF4444]">{errorMsg}</Text>
                </View>
              ) : null}

              {/* Action CTAs: NO ARROW ICONS */}
              <View className="gap-3">
                <Pressable
                  onPress={handleBlockAndReplace}
                  disabled={loading}
                  accessibilityRole="button"
                  accessibilityLabel="Permanently block and replace card"
                  className="w-full py-4 rounded-2xl bg-[#DC2626] items-center justify-center active:bg-[#B91C1C] shadow-lg"
                >
                  <Text className="text-sm font-black text-white uppercase tracking-wider">
                    {loading ? 'PROCESSING...' : 'BLOCK & REPLACE CARD'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={onClose}
                  disabled={loading}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel report"
                  className="py-3 items-center justify-center rounded-xl bg-white/5 border border-white/10 active:bg-white/10"
                >
                  <Text className="text-sm font-bold text-[#94A3B8]">
                    CANCEL
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};
