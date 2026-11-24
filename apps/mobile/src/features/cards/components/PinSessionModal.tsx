import React, { useState } from 'react';
import { Modal, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable } from '@/tw';
import { KeyRound, ShieldCheck, X, ExternalLink, Lock } from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';
import { biometricService } from '@/services/biometric-service';

interface PinSessionModalProps {
  visible: boolean;
  last4: string;
  loading?: boolean;
  onClose: () => void;
  onLaunchSession: () => void;
}

export const PinSessionModal: React.FC<PinSessionModalProps> = ({
  visible,
  last4,
  loading = false,
  onClose,
  onLaunchSession,
}) => {
  const insets = useSafeAreaInsets();
  const [authError, setAuthError] = useState('');

  const handleContinue = async () => {
    setAuthError('');
    const res = await biometricService.authenticate(
      'Authenticate to generate secure card PIN session',
    );
    if (!res.success) {
      setAuthError(res.error || 'Biometric authentication required');
      return;
    }
    onLaunchSession();
  };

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
              <View className="w-10 h-10 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/30 items-center justify-center">
                <KeyRound size={20} color="#38BDF8" />
              </View>
              <View>
                <Text className="text-base font-extrabold text-white">
                  Change Card PIN (CRD-3)
                </Text>
                <Text className="text-xs text-[#94A3B8]">
                  Card ending •••• {last4}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close PIN dialog"
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
            >
              <X size={18} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Security Architecture Explainer */}
          <View className="bg-[#142036]/70 border border-white/10 rounded-xl p-4 mb-4">
            <View className="flex-row items-start gap-2.5 mb-3">
              <ShieldCheck size={18} color="#10B981" className="mt-0.5" />
              <View className="flex-1">
                <Text className="text-xs font-bold text-white mb-1">
                  Processor-Hosted Secure Session
                </Text>
                <Text className="text-xs text-[#CBD5E1]" style={{ lineHeight: 18 }}>
                  You will set your new 4-digit card PIN on an encrypted secure session provided directly by our 1LINK payment card processor. Apex Bank never sees, transmits, or stores your card PIN.
                </Text>
              </View>
            </View>

            <View className="pt-3 border-t border-white/10 gap-2">
              <View className="flex-row items-center gap-2">
                <Lock size={12} color="#F59E0B" />
                <Text className="text-[11px] text-[#94A3B8]">
                  End-to-end hardware security module (HSM) encryption
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Lock size={12} color="#F59E0B" />
                <Text className="text-[11px] text-[#94A3B8]">
                  Single-use session valid for 120 seconds
                </Text>
              </View>
            </View>
          </View>

          {authError ? (
            <View className="mb-4 p-3 bg-[#EF4444]/15 border border-[#EF4444]/30 rounded-xl">
              <Text className="text-xs text-[#EF4444] font-medium">{authError}</Text>
            </View>
          ) : null}

          {/* Action CTAs: NO ARROW ICONS */}
          <View className="gap-3">
            <GradientButton
              title="CONTINUE TO SECURE PIN HOST"
              onPress={handleContinue}
              loading={loading}
              loadingText="STARTING SESSION..."
              height={52}
              borderRadius={16}
            />

            <Pressable
              onPress={onClose}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Cancel PIN change"
              className="py-3 items-center justify-center rounded-xl bg-white/5 border border-white/10 active:bg-white/10"
            >
              <Text className="text-sm font-bold text-[#94A3B8]">
                CANCEL
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
