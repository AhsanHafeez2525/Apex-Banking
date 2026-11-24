import React, { useState, useEffect } from 'react';
import { Modal, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, TextInput, Pressable } from '@/tw';
import { X, Sliders, Banknote, Store, Laptop, AlertCircle } from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';
import { biometricService } from '@/services/biometric-service';
import { CardControls } from '../types';

interface LimitEditorModalProps {
  visible: boolean;
  controls: CardControls;
  loading?: boolean;
  onClose: () => void;
  onSaveLimits: (limits: {
    atmLimit: string;
    posLimit: string;
    ecommerceLimit: string;
  }) => void;
}

export const LimitEditorModal: React.FC<LimitEditorModalProps> = ({
  visible,
  controls,
  loading = false,
  onClose,
  onSaveLimits,
}) => {
  const insets = useSafeAreaInsets();

  const [atmLimit, setAtmLimit] = useState('');
  const [posLimit, setPosLimit] = useState('');
  const [ecommerceLimit, setEcommerceLimit] = useState('');
  const [validationError, setValidationError] = useState('');

  const atmMax = parseFloat(controls.limits.atm.max.amount) || 200000;
  const posMax = parseFloat(controls.limits.pos.max.amount) || 500000;
  const ecomMax = parseFloat(controls.limits.ecommerce.max.amount) || 200000;

  useEffect(() => {
    if (visible) {
      setAtmLimit(String(Math.round(parseFloat(controls.limits.atm.amount.amount) || 100000)));
      setPosLimit(String(Math.round(parseFloat(controls.limits.pos.amount.amount) || 250000)));
      setEcommerceLimit(String(Math.round(parseFloat(controls.limits.ecommerce.amount.amount) || 150000)));
      setValidationError('');
    }
  }, [visible, controls]);

  const handleSave = async () => {
    setValidationError('');
    const atmVal = parseFloat(atmLimit) || 0;
    const posVal = parseFloat(posLimit) || 0;
    const ecomVal = parseFloat(ecommerceLimit) || 0;

    if (atmVal < 0 || atmVal > atmMax) {
      setValidationError(`ATM limit must be between Rs 0 and Rs ${atmMax.toLocaleString()}`);
      return;
    }
    if (posVal < 0 || posVal > posMax) {
      setValidationError(`POS limit must be between Rs 0 and Rs ${posMax.toLocaleString()}`);
      return;
    }
    if (ecomVal < 0 || ecomVal > ecomMax) {
      setValidationError(`E-Commerce limit must be between Rs 0 and Rs ${ecomMax.toLocaleString()}`);
      return;
    }

    // Biometric confirmation per security rules
    const authRes = await biometricService.authenticate(
      'Authorize updated daily card spending limits',
    );
    if (!authRes.success) {
      setValidationError(authRes.error || 'Biometric authorization required to change limits');
      return;
    }

    onSaveLimits({
      atmLimit: atmVal.toFixed(2),
      posLimit: posVal.toFixed(2),
      ecommerceLimit: ecomVal.toFixed(2),
    });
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
            {/* Header */}
            <View className="flex-row items-center justify-between px-4 pb-3 border-b border-white/10">
              <View className="flex-row items-center gap-2.5">
                <View className="w-9 h-9 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/30 items-center justify-center">
                  <Sliders size={18} color="#38BDF8" />
                </View>
                <View>
                  <Text className="text-xl font-black text-white">
                    Daily Spending Limits
                  </Text>
                  <Text className="text-xs text-[#94A3B8]">
                    Configure ATM, POS & Online limits (CRD-4)
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close limit editor"
                className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
              >
                <X size={18} color="#94A3B8" />
              </Pressable>
            </View>

            {/* Scrollable Form Body */}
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
              {validationError ? (
                <View className="p-3 bg-[#EF4444]/15 border border-[#EF4444]/30 rounded-xl mb-4 flex-row items-center gap-2">
                  <AlertCircle size={15} color="#EF4444" />
                  <Text className="text-xs text-[#EF4444] flex-1">
                    {validationError}
                  </Text>
                </View>
              ) : null}

              {/* 1. ATM Cash Limit */}
              <View className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-4">
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-2">
                    <Banknote size={16} color="#F59E0B" />
                    <Text className="text-sm font-bold text-white">
                      ATM Cash Limit
                    </Text>
                  </View>
                  <Text className="text-[11px] font-semibold text-[#F59E0B]">
                    Max: Rs {atmMax.toLocaleString()}
                  </Text>
                </View>

                <View className="flex-row items-center bg-[#090E17] border border-white/10 rounded-xl px-3.5 py-2.5 mb-2.5">
                  <Text className="text-sm font-bold text-[#94A3B8] mr-2">
                    Rs
                  </Text>
                  <TextInput
                    value={atmLimit}
                    onChangeText={setAtmLimit}
                    keyboardType="numeric"
                    className="flex-1 text-base font-bold text-white"
                  />
                </View>

                {/* Preset Chips */}
                <View className="flex-row gap-2">
                  {['25000', '50000', '100000', '200000'].map((val) => (
                    <Pressable
                      key={val}
                      onPress={() => setAtmLimit(val)}
                      className={`px-2.5 py-1 rounded-lg border ${
                        atmLimit === val
                          ? 'bg-[#F59E0B]/20 border-[#F59E0B]'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-bold ${
                          atmLimit === val ? 'text-[#F59E0B]' : 'text-[#94A3B8]'
                        }`}
                      >
                        {parseInt(val) / 1000}k
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* 2. POS Store Spending Limit (DI-18) */}
              <View className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-4">
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-2">
                    <Store size={16} color="#38BDF8" />
                    <Text className="text-sm font-bold text-white">
                      POS Store Spending (DI-18)
                    </Text>
                  </View>
                  <Text className="text-[11px] font-semibold text-[#38BDF8]">
                    Max: Rs {posMax.toLocaleString()}
                  </Text>
                </View>

                <View className="flex-row items-center bg-[#090E17] border border-white/10 rounded-xl px-3.5 py-2.5 mb-2.5">
                  <Text className="text-sm font-bold text-[#94A3B8] mr-2">
                    Rs
                  </Text>
                  <TextInput
                    value={posLimit}
                    onChangeText={setPosLimit}
                    keyboardType="numeric"
                    className="flex-1 text-base font-bold text-white"
                  />
                </View>

                {/* Preset Chips */}
                <View className="flex-row gap-2">
                  {['50000', '100000', '250000', '500000'].map((val) => (
                    <Pressable
                      key={val}
                      onPress={() => setPosLimit(val)}
                      className={`px-2.5 py-1 rounded-lg border ${
                        posLimit === val
                          ? 'bg-[#38BDF8]/20 border-[#38BDF8]'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-bold ${
                          posLimit === val ? 'text-[#38BDF8]' : 'text-[#94A3B8]'
                        }`}
                      >
                        {parseInt(val) / 1000}k
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* 3. E-Commerce Limit */}
              <View className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-4">
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-2">
                    <Laptop size={16} color="#10B981" />
                    <Text className="text-sm font-bold text-white">
                      E-Commerce Limit
                    </Text>
                  </View>
                  <Text className="text-[11px] font-semibold text-[#10B981]">
                    Max: Rs {ecomMax.toLocaleString()}
                  </Text>
                </View>

                <View className="flex-row items-center bg-[#090E17] border border-white/10 rounded-xl px-3.5 py-2.5 mb-2.5">
                  <Text className="text-sm font-bold text-[#94A3B8] mr-2">
                    Rs
                  </Text>
                  <TextInput
                    value={ecommerceLimit}
                    onChangeText={setEcommerceLimit}
                    keyboardType="numeric"
                    className="flex-1 text-base font-bold text-white"
                  />
                </View>

                {/* Preset Chips */}
                <View className="flex-row gap-2">
                  {['25000', '50000', '100000', '200000'].map((val) => (
                    <Pressable
                      key={val}
                      onPress={() => setEcommerceLimit(val)}
                      className={`px-2.5 py-1 rounded-lg border ${
                        ecommerceLimit === val
                          ? 'bg-[#10B981]/20 border-[#10B981]'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-bold ${
                          ecommerceLimit === val ? 'text-[#10B981]' : 'text-[#94A3B8]'
                        }`}
                      >
                        {parseInt(val) / 1000}k
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </ScrollView>

            {/* Sticky Bottom Footer: NO ARROW ICONS */}
            <View
              style={{
                paddingBottom: Math.max(insets.bottom, 16),
                backgroundColor: '#0C182B',
              }}
              className="border-t border-white/10 px-4 pt-3"
            >
              <GradientButton
                title="SAVE CHANGES"
                onPress={handleSave}
                loading={loading}
                loadingText="SAVING..."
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
