import React, { useState, useEffect } from 'react';
import { Modal, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable, TextInput } from '@/tw';
import { X, Smartphone, Wallet, AlertCircle } from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';
import { Biller } from '../types';

interface TopupModalProps {
  visible: boolean;
  topupBillers: Biller[];
  defaultBillerId?: string;
  account?: {
    name: string;
    maskedIban: string;
    availableBalance: string;
  };
  loading?: boolean;
  onClose: () => void;
  onSubmitTopup: (billerId: string, msisdn: string, amount: string) => void;
}

export const TopupModal: React.FC<TopupModalProps> = ({
  visible,
  topupBillers,
  defaultBillerId,
  account = {
    name: 'Apex Checking',
    maskedIban: '•• 6702',
    availableBalance: '1849250.00',
  },
  loading = false,
  onClose,
  onSubmitTopup,
}) => {
  const insets = useSafeAreaInsets();

  const [selectedBillerId, setSelectedBillerId] = useState(defaultBillerId || '');
  const [mobileNumber, setMobileNumber] = useState('');
  const [selectedAmount, setSelectedAmount] = useState('500');
  const [customAmount, setCustomAmount] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const amountPresets = ['100', '200', '500', '1000'];

  useEffect(() => {
    if (visible) {
      if (defaultBillerId) {
        setSelectedBillerId(defaultBillerId);
      } else if (topupBillers.length > 0 && !selectedBillerId) {
        setSelectedBillerId(topupBillers[0].id);
      }
      setErrorMsg('');
    }
  }, [visible, defaultBillerId, topupBillers]);

  // Operator auto-detection from prefix
  const handlePhoneChange = (val: string) => {
    setMobileNumber(val);
    setErrorMsg('');

    const clean = val.replace(/[\s\-+]/g, '');
    const prefix = clean.startsWith('92') ? `0${clean.slice(2, 5)}` : clean.slice(0, 4);

    if (prefix.length >= 4) {
      const p3 = prefix.slice(0, 3);
      if (p3 === '030' || p3 === '032') {
        const jazz = topupBillers.find((b) => b.name.toLowerCase().includes('jazz'));
        if (jazz) setSelectedBillerId(jazz.id);
      } else if (p3 === '034') {
        const telenor = topupBillers.find((b) => b.name.toLowerCase().includes('telenor'));
        if (telenor) setSelectedBillerId(telenor.id);
      } else if (p3 === '031') {
        const zong = topupBillers.find((b) => b.name.toLowerCase().includes('zong'));
        if (zong) setSelectedBillerId(zong.id);
      } else if (p3 === '033') {
        const ufone = topupBillers.find((b) => b.name.toLowerCase().includes('ufone'));
        if (ufone) setSelectedBillerId(ufone.id);
      }
    }
  };

  const handleAmountChipPress = (amt: string) => {
    setSelectedAmount(amt);
    setCustomAmount('');
    setErrorMsg('');
  };

  const handleCustomAmountChange = (val: string) => {
    setCustomAmount(val);
    setSelectedAmount('');
    setErrorMsg('');
  };

  const handleSubmit = () => {
    setErrorMsg('');
    const cleanNumber = mobileNumber.replace(/[\s\-+]/g, '');
    const normalised = cleanNumber.startsWith('92') ? `0${cleanNumber.slice(2)}` : cleanNumber;

    if (!/^03\d{9}$/.test(normalised)) {
      setErrorMsg('Please enter a valid 11-digit Pakistani mobile number (03XXXXXXXXX).');
      return;
    }

    const finalAmount = customAmount ? parseFloat(customAmount) : parseFloat(selectedAmount);
    if (isNaN(finalAmount) || finalAmount < 100 || finalAmount > 10000) {
      setErrorMsg('Top-up amount must be between Rs 100 and Rs 10,000.');
      return;
    }

    if (!selectedBillerId) {
      setErrorMsg('Please select a mobile operator.');
      return;
    }

    onSubmitTopup(selectedBillerId, normalised, finalAmount.toFixed(2));
  };

  const activeAmount = customAmount || selectedAmount || '0.00';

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
            {/* Header (Padded safely below Dynamic Island) */}
            <View className="flex-row items-center justify-between px-4 pb-3 border-b border-white/10">
              <View>
                <Text className="text-xl font-black text-white">
                  Mobile Top-Up (Prepaid)
                </Text>
                <Text className="text-xs text-[#94A3B8] mt-0.5">
                  Instant airtime recharge for all networks
                </Text>
              </View>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close mobile top-up"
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
                paddingTop: 12,
                paddingBottom: 24,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
            {/* Operator Selection */}
            <View className="mb-4">
              <Text className="text-xs font-bold text-[#CBD5E1] uppercase tracking-wider mb-2">
                Select Network Operator
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {topupBillers.map((op) => {
                  const isSelected = selectedBillerId === op.id;
                  return (
                    <Pressable
                      key={op.id}
                      onPress={() => setSelectedBillerId(op.id)}
                      className={`px-3.5 py-2 rounded-xl border flex-row items-center ${
                        isSelected
                          ? 'bg-[#38BDF8]/20 border-[#38BDF8]'
                          : 'bg-[#142036] border-white/10 active:bg-[#1E293B]'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          isSelected ? 'text-[#38BDF8]' : 'text-white'
                        }`}
                      >
                        {op.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Mobile Number Input */}
            <View className="mb-4">
              <Text className="text-xs font-bold text-[#CBD5E1] uppercase tracking-wider mb-2">
                Mobile Number
              </Text>
              <View
                className={`flex-row items-center bg-[#142036] border rounded-xl px-3.5 py-3 ${
                  errorMsg && errorMsg.includes('mobile')
                    ? 'border-[#EF4444]'
                    : 'border-white/15'
                }`}
              >
                <Smartphone size={18} color="#94A3B8" className="mr-2" />
                <TextInput
                  value={mobileNumber}
                  onChangeText={handlePhoneChange}
                  placeholder="03001234567"
                  placeholderTextColor="#64748B"
                  keyboardType="phone-pad"
                  maxLength={11}
                  className="flex-1 text-base font-bold text-white tracking-wider"
                />
              </View>
            </View>

            {/* Amount Chips */}
            <View className="mb-4">
              <Text className="text-xs font-bold text-[#CBD5E1] uppercase tracking-wider mb-2">
                Select Recharge Amount
              </Text>
              <View className="flex-row gap-2 mb-2">
                {amountPresets.map((amt) => {
                  const isSelected = selectedAmount === amt;
                  return (
                    <Pressable
                      key={amt}
                      onPress={() => handleAmountChipPress(amt)}
                      className={`flex-1 py-2.5 rounded-xl border items-center justify-center ${
                        isSelected
                          ? 'bg-[#F59E0B]/20 border-[#F59E0B]'
                          : 'bg-[#142036] border-white/10 active:bg-[#1E293B]'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          isSelected ? 'text-[#F59E0B]' : 'text-white'
                        }`}
                      >
                        Rs {amt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Custom Amount */}
              <TextInput
                value={customAmount}
                onChangeText={handleCustomAmountChange}
                placeholder="Or enter custom amount (Rs 100 - Rs 10,000)"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
                className={`bg-[#142036] border rounded-xl px-3.5 py-2.5 text-xs text-white ${
                  customAmount ? 'border-[#F59E0B]' : 'border-white/10'
                }`}
              />
            </View>

            {/* Pay From Account */}
            <View className="bg-[#142036]/65 border border-white/10 rounded-xl p-3 mb-4">
              <View className="flex-row items-center justify-between mb-1">
                <View className="flex-row items-center gap-1.5">
                  <Wallet size={12} color="#94A3B8" />
                  <Text className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                    PAY FROM ACCOUNT
                  </Text>
                </View>
                <Text className="text-[10px] font-semibold text-[#10B981]">
                  Available: Rs {parseFloat(account.availableBalance).toLocaleString('en-PK', { minimumFractionDigits: 2 })}
                </Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-bold text-white">
                  {account.name}
                </Text>
                <Text className="text-xs font-mono text-[#CBD5E1]">
                  {account.maskedIban}
                </Text>
              </View>
            </View>

            {errorMsg ? (
              <View className="flex-row items-center mb-3 gap-1.5">
                <AlertCircle size={14} color="#EF4444" />
                <Text className="text-xs text-[#EF4444] flex-1">{errorMsg}</Text>
              </View>
            ) : null}

            <View className="h-6" />
          </ScrollView>

          {/* Sticky Persistent Bottom Bar (ALWAYS FULLY VISIBLE, NEVER CUT OFF) */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="bg-[#0C182B] border-t border-white/10 px-4 pt-3"
          >
            <GradientButton
              title={`CONFIRM TOP-UP (Rs ${parseFloat(activeAmount || '0').toFixed(2)})`}
              onPress={handleSubmit}
              loading={loading}
              loadingText="PROCESSING..."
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
