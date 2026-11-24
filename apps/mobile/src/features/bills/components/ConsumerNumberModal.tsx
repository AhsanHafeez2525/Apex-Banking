import React, { useState, useEffect } from 'react';
import { Modal, Switch, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable, TextInput } from '@/tw';
import { X, FileText, Bookmark, Info, AlertCircle } from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';
import { Biller } from '../types';

interface ConsumerNumberModalProps {
  visible: boolean;
  biller: Biller | null;
  initialConsumerNo?: string;
  loading?: boolean;
  onClose: () => void;
  onFetchBill: (consumerNo: string, saveBiller: boolean, nickname: string) => void;
}

export const ConsumerNumberModal: React.FC<ConsumerNumberModalProps> = ({
  visible,
  biller,
  initialConsumerNo = '',
  loading = false,
  onClose,
  onFetchBill,
}) => {
  const insets = useSafeAreaInsets();
  const [consumerNo, setConsumerNo] = useState(initialConsumerNo);
  const [saveBiller, setSaveBiller] = useState(false);
  const [nickname, setNickname] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (visible && biller) {
      setConsumerNo(initialConsumerNo);
      setValidationError('');
      if (initialConsumerNo && !nickname) {
        setNickname(`${biller.name} Home`);
      }
    }
  }, [visible, biller, initialConsumerNo]);

  if (!biller) return null;

  const handleFetch = () => {
    setValidationError('');
    const clean = consumerNo.trim().replace(/[\s\-]/g, '');

    if (!clean) {
      setValidationError('Please enter your consumer number.');
      return;
    }

    try {
      const regex = new RegExp(biller.consumerNoPattern);
      if (!regex.test(clean)) {
        setValidationError(
          `Invalid format for ${biller.name}. ${biller.consumerNoHint}`,
        );
        return;
      }
    } catch {
      // Regex fallback
    }

    if (saveBiller && !nickname.trim()) {
      setValidationError('Please enter a nickname to save this biller.');
      return;
    }

    onFetchBill(clean, saveBiller, nickname.trim());
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: '#090E17' }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, backgroundColor: '#090E17' }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: '#090E17',
              paddingTop: Math.max(insets.top + 8, 48),
            }}
          >
            {/* Header (Safely positioned below Dynamic Island) */}
            <View className="flex-row items-center justify-between px-4 pb-3 border-b border-white/10">
              <View className="flex-1 pr-3">
                <View className="flex-row items-center gap-2">
                  <Text className="text-xl font-black text-white">
                    {biller.name}
                  </Text>
                  <View className="bg-[#38BDF8]/15 border border-[#38BDF8]/30 px-2 py-0.5 rounded">
                    <Text className="text-[10px] font-bold text-[#38BDF8] uppercase tracking-wider">
                      {biller.category}
                    </Text>
                  </View>
                </View>
                <Text className="text-xs text-[#94A3B8] mt-0.5">
                  {biller.fullName}
                </Text>
              </View>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close consumer entry"
                className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
              >
                <X size={18} color="#94A3B8" />
              </Pressable>
            </View>

            {/* Form Content */}
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingTop: 16,
                paddingBottom: 24,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Helper Hint Card */}
              <View className="bg-[#142036]/80 border border-white/10 rounded-xl p-3.5 mb-4 flex-row items-start">
                <Info size={16} color="#38BDF8" className="mr-2.5 mt-0.5" />
                <View className="flex-1">
                  <Text className="text-xs font-bold text-white mb-0.5">
                    {biller.consumerNoLabel}
                  </Text>
                  <Text className="text-xs text-[#94A3B8]" style={{ lineHeight: 18 }}>
                    {biller.consumerNoHint}
                  </Text>
                </View>
              </View>

              {/* Consumer / Reference Number Input */}
              <View className="mb-4">
                <Text className="text-xs font-bold text-[#CBD5E1] uppercase tracking-wider mb-2">
                  Consumer / Reference Number
                </Text>
                <View
                  className={`flex-row items-center bg-[#142036] border rounded-xl px-3.5 py-3 ${
                    validationError ? 'border-[#EF4444]' : 'border-white/15'
                  }`}
                >
                  <FileText size={18} color="#94A3B8" className="mr-2.5" />
                  <TextInput
                    value={consumerNo}
                    onChangeText={(val) => {
                      setConsumerNo(val);
                      setValidationError('');
                    }}
                    placeholder="e.g. 09281048194"
                    placeholderTextColor="#64748B"
                    keyboardType="default"
                    autoCapitalize="characters"
                    className="flex-1 text-base font-bold text-white tracking-wider"
                  />
                </View>
                {validationError ? (
                  <View className="flex-row items-center mt-1.5 gap-1.5">
                    <AlertCircle size={13} color="#EF4444" />
                    <Text className="text-xs text-[#EF4444]">
                      {validationError}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Save Biller Toggle */}
              <View className="bg-[#142036]/65 border border-white/10 rounded-xl p-3.5 mb-4">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <Bookmark size={16} color="#F59E0B" />
                    <View>
                      <Text className="text-xs font-bold text-white">
                        Save this biller
                      </Text>
                      <Text className="text-[10px] text-[#94A3B8]">
                        Save with nickname for quick one-tap inquiry
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={saveBiller}
                    onValueChange={setSaveBiller}
                    trackColor={{ false: '#334155', true: '#F59E0B' }}
                    thumbColor={saveBiller ? '#FFFFFF' : '#94A3B8'}
                  />
                </View>

                {saveBiller && (
                  <View className="mt-3 pt-3 border-t border-white/10">
                    <Text className="text-[11px] font-bold text-[#94A3B8] mb-1.5 uppercase">
                      Biller Nickname (e.g. Home Gas)
                    </Text>
                    <TextInput
                      value={nickname}
                      onChangeText={setNickname}
                      placeholder="e.g. My Home Gas Bill"
                      placeholderTextColor="#64748B"
                      className="bg-[#0B132B] border border-white/15 rounded-xl px-3 py-2.5 text-sm font-semibold text-white"
                    />
                  </View>
                )}
              </View>

              <View className="h-6" />
            </ScrollView>

            {/* Sticky Persistent Bottom Bar (ALWAYS FULLY VISIBLE, NEVER CUT OFF) */}
            <View
              style={{
                paddingBottom: Math.max(insets.bottom, 16),
                backgroundColor: '#0C182B',
              }}
              className="border-t border-white/10 px-4 pt-3"
            >
              <GradientButton
                title="FETCH BILL"
                onPress={handleFetch}
                loading={loading}
                loadingText="FETCHING BILL..."
                height={52}
                borderRadius={16}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};
