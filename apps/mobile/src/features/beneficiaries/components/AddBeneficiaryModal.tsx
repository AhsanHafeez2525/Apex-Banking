import React, { useState } from 'react';
import { Modal, ActivityIndicator, Alert } from 'react-native';
import { View, Text, TextInput, Pressable, ScrollView } from '@/tw';
import {
  X,
  ShieldCheck,
  Building2,
  ChevronDown,
  CheckCircle2,
  Lock,
  Clock,
  KeyRound,
  AlertCircle,
} from 'lucide-react-native';
import { Bank, Beneficiary, TitleFetchResult } from '../types';
import { beneficiariesApi } from '../api/beneficiaries-api';
import { TitleCard } from './TitleCard';
import { MismatchWarning } from './MismatchWarning';
import { BankPickerModal } from './BankPickerModal';
import { GradientButton } from '@/components/ui/gradient-button';

interface AddBeneficiaryModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: (beneficiary: Beneficiary) => void;
}

type RailOption = 'raast' | 'ibft' | 'intra';

export const AddBeneficiaryModal: React.FC<AddBeneficiaryModalProps> = ({
  visible,
  onClose,
  onSaved,
}) => {
  const [rail, setRail] = useState<RailOption>('raast');
  const [identifier, setIdentifier] = useState('');
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [bankPickerVisible, setBankPickerVisible] = useState(false);
  const [expectedName, setExpectedName] = useState('');
  const [nickname, setNickname] = useState('');

  // Title verification state
  const [verifying, setVerifying] = useState(false);
  const [titleResult, setTitleResult] = useState<TitleFetchResult | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Save & Step-Up OTP challenge state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingChallengeId, setPendingChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerifying, setOtpVerifying] = useState(false);

  const resetForm = () => {
    setIdentifier('');
    setSelectedBank(null);
    setExpectedName('');
    setNickname('');
    setTitleResult(null);
    setVerifyError(null);
    setSaveError(null);
    setPendingChallengeId(null);
    setOtpCode('');
  };

  const handleVerify = async () => {
    if (!identifier.trim()) {
      setVerifyError('Please enter account number, IBAN or mobile');
      return;
    }
    if (rail === 'ibft' && !selectedBank && !identifier.toUpperCase().startsWith('PK')) {
      setVerifyError('Please select a destination bank');
      return;
    }

    setVerifying(true);
    setVerifyError(null);
    setTitleResult(null);

    try {
      const res = await beneficiariesApi.fetchTitle({
        rail,
        accountOrRaastId: identifier.trim(),
        bankCode: selectedBank?.code,
        expectedName: expectedName.trim() || undefined,
      });
      setTitleResult(res);
      // Auto-populate nickname in title case
      const titleWords = res.title.split(' ').map((w) => w.charAt(0) + w.slice(1).toLowerCase());
      setNickname(titleWords.slice(0, 2).join(' '));
    } catch (err: any) {
      setVerifyError(err.message || 'Failed to verify account title');
    } finally {
      setVerifying(false);
    }
  };

  const handleSave = async (verifiedChallengeId?: string) => {
    if (!titleResult) return;
    if (!nickname.trim()) {
      setSaveError('Please enter a nickname for this payee');
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      const saved = await beneficiariesApi.createBeneficiary(
        {
          titleFetchId: titleResult.titleFetchId,
          titleToken: titleResult.titleToken,
          nickname: nickname.trim(),
        },
        {
          challengeId: verifiedChallengeId || pendingChallengeId || undefined,
        },
      );

      resetForm();
      onSaved(saved);
      onClose();
    } catch (err: any) {
      if (err.status === 428 || err.error === 'CHALLENGE_REQUIRED') {
        // Step-up OTP challenge requested
        const challengeId = err.meta?.challengeId;
        setPendingChallengeId(challengeId);
      } else if (err.status === 409) {
        setSaveError('This payee is already saved in your beneficiaries directory.');
      } else {
        setSaveError(err.message || 'Failed to save payee');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyOtpAndSave = async () => {
    if (!pendingChallengeId || otpCode.length < 6) {
      setSaveError('Please enter the 6-digit verification code');
      return;
    }

    setOtpVerifying(true);
    setSaveError(null);

    try {
      await beneficiariesApi.verifyChallengeOtp(pendingChallengeId, otpCode.trim());
      // Step-up verified, now proceed to save
      await handleSave(pendingChallengeId);
    } catch (err: any) {
      setSaveError(err.message || 'Invalid verification code. Try again.');
    } finally {
      setOtpVerifying(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/70">
        <View className="h-[90%] bg-[#080D1A] rounded-t-3xl border-t border-white/10 p-5">
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-white/10">
            <View>
              <Text className="text-white font-bold text-xl">Add New Payee</Text>
              <Text className="text-slate-400 text-xs">Verify title & save destination</Text>
            </View>
            <Pressable
              onPress={() => {
                resetForm();
                onClose();
              }}
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:opacity-75"
            >
              <X size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          <ScrollView className="flex-1 mt-4" showsVerticalScrollIndicator={false}>
            {/* Step-Up Challenge Sheet View */}
            {pendingChallengeId ? (
              <View className="p-4 rounded-2xl bg-[rgba(20,32,54,0.85)] border border-amber-500/30 mb-4">
                <View className="w-12 h-12 rounded-full bg-amber-500/20 items-center justify-center mb-3">
                  <KeyRound size={24} color="#F59E0B" />
                </View>
                <Text className="text-white font-bold text-base">OTP Verification Required</Text>
                <Text className="text-slate-300 text-xs mt-1 leading-5">
                  An SMS verification code was dispatched to your registered phone (•••• 543) to authorize adding this new payee.
                </Text>

                <View className="mt-4 mb-2">
                  <Text className="text-slate-400 text-xs font-semibold uppercase mb-1.5">
                    Enter 6-Digit SMS Code
                  </Text>
                  <TextInput
                    value={otpCode}
                    onChangeText={setOtpCode}
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="123456"
                    placeholderTextColor="#64748B"
                    className="h-12 bg-black/40 border border-white/15 rounded-xl px-4 text-white text-lg font-bold tracking-widest text-center"
                  />
                  <Text className="text-slate-500 text-[11px] mt-1 text-center">
                    Demo code: enter <Text className="text-amber-400 font-bold">123456</Text>
                  </Text>
                </View>

                {saveError && (
                  <View className="flex-row items-center mt-2 p-2 rounded bg-rose-500/10 border border-rose-500/20">
                    <AlertCircle size={14} color="#EF4444" />
                    <Text className="text-[#EF4444] text-xs ml-1.5 flex-1">{saveError}</Text>
                  </View>
                )}

                <Pressable
                  onPress={handleVerifyOtpAndSave}
                  disabled={otpVerifying || otpCode.length < 6}
                  className={`h-12 rounded-xl items-center justify-center mt-4 ${
                    otpVerifying || otpCode.length < 6
                      ? 'bg-slate-700 opacity-60'
                      : 'bg-[#10B981] active:opacity-85'
                  }`}
                >
                  {otpVerifying ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text className="text-slate-900 font-extrabold text-sm uppercase tracking-wide">
                      Verify & Confirm Payee
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => setPendingChallengeId(null)}
                  className="mt-3 py-2 items-center"
                >
                  <Text className="text-slate-400 text-xs">Cancel verification</Text>
                </Pressable>
              </View>
            ) : (
              <>
                {/* 1. Rail Selector Tabs */}
                <Text className="text-slate-400 text-xs font-bold uppercase mb-2">
                  Select Payment Rail
                </Text>
                <View className="flex-row p-1 bg-[rgba(20,32,54,0.85)] rounded-xl border border-white/10 mb-4">
                  <Pressable
                    onPress={() => {
                      setRail('raast');
                      setTitleResult(null);
                    }}
                    className={`flex-1 py-2 items-center rounded-lg ${
                      rail === 'raast' ? 'bg-[#38BDF8] shadow' : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        rail === 'raast' ? 'text-slate-950 font-extrabold' : 'text-slate-400'
                      }`}
                    >
                      Raast ID
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setRail('ibft');
                      setTitleResult(null);
                    }}
                    className={`flex-1 py-2 items-center rounded-lg ${
                      rail === 'ibft' ? 'bg-[#38BDF8] shadow' : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        rail === 'ibft' ? 'text-slate-950 font-extrabold' : 'text-slate-400'
                      }`}
                    >
                      IBFT / Bank
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setRail('intra');
                      setTitleResult(null);
                    }}
                    className={`flex-1 py-2 items-center rounded-lg ${
                      rail === 'intra' ? 'bg-[#38BDF8] shadow' : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        rail === 'intra' ? 'text-slate-950 font-extrabold' : 'text-slate-400'
                      }`}
                    >
                      Apex Account
                    </Text>
                  </Pressable>
                </View>

                {/* Bank Picker (for IBFT) */}
                {rail === 'ibft' && (
                  <View className="mb-4">
                    <Text className="text-slate-400 text-xs font-semibold mb-1.5">
                      Destination Bank
                    </Text>
                    <Pressable
                      onPress={() => setBankPickerVisible(true)}
                      className="h-12 flex-row items-center justify-between px-3.5 bg-[rgba(20,32,54,0.70)] border border-white/10 rounded-xl"
                    >
                      <View className="flex-row items-center flex-1 mr-2">
                        <Building2 size={16} color="#38BDF8" />
                        <Text
                          className={`text-sm ml-2.5 font-medium ${
                            selectedBank ? 'text-white' : 'text-slate-500'
                          }`}
                          numberOfLines={1}
                        >
                          {selectedBank ? selectedBank.name : 'Choose bank...'}
                        </Text>
                      </View>
                      <ChevronDown size={16} color="#94A3B8" />
                    </Pressable>
                  </View>
                )}

                {/* Account / Raast ID Input */}
                <View className="mb-4">
                  <Text className="text-slate-400 text-xs font-semibold mb-1.5">
                    {rail === 'raast'
                      ? 'Mobile Number / Raast ID'
                      : rail === 'ibft'
                      ? 'Account Number or 24-char IBAN'
                      : 'Apex Account Number'}
                  </Text>
                  <TextInput
                    value={identifier}
                    onChangeText={(val) => {
                      setIdentifier(val);
                      setTitleResult(null);
                    }}
                    keyboardType={rail === 'raast' ? 'phone-pad' : 'default'}
                    placeholder={
                      rail === 'raast'
                        ? '03009876543'
                        : rail === 'ibft'
                        ? 'PK36SCBL0000001123456702'
                        : '0000001123456702'
                    }
                    placeholderTextColor="#64748B"
                    className="h-12 bg-[rgba(20,32,54,0.70)] border border-white/10 rounded-xl px-3.5 text-white text-sm font-medium"
                  />
                </View>

                {/* Optional Expected Name (for Mismatch Warning, TC-TRF-12) */}
                <View className="mb-4">
                  <Text className="text-slate-400 text-xs font-semibold mb-1.5">
                    Expected Name <Text className="text-slate-500">(Optional mismatch check)</Text>
                  </Text>
                  <TextInput
                    value={expectedName}
                    onChangeText={setExpectedName}
                    placeholder="e.g. Usman Khan"
                    placeholderTextColor="#64748B"
                    className="h-12 bg-[rgba(20,32,54,0.70)] border border-white/10 rounded-xl px-3.5 text-white text-sm font-medium"
                  />
                </View>

                {/* Verification Action */}
                {!titleResult && (
                  <Pressable
                    onPress={handleVerify}
                    disabled={verifying}
                    className="h-12 rounded-xl bg-gradient-to-r bg-[#0284C7] items-center justify-center mt-2 mb-4 active:opacity-80"
                  >
                    {verifying ? (
                      <View className="flex-row items-center">
                        <ActivityIndicator color="#FFFFFF" size="small" />
                        <Text className="text-white font-bold text-sm ml-2">Verifying Title with SBP...</Text>
                      </View>
                    ) : (
                      <View className="flex-row items-center">
                        <ShieldCheck size={18} color="#FFFFFF" />
                        <Text className="text-white font-bold text-sm ml-2">Verify Account Title</Text>
                      </View>
                    )}
                  </Pressable>
                )}

                {/* Errors */}
                {verifyError && (
                  <View className="flex-row items-center p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 mb-4">
                    <AlertCircle size={16} color="#EF4444" />
                    <Text className="text-[#EF4444] text-xs ml-2 flex-1">{verifyError}</Text>
                  </View>
                )}

                {/* Verified Title Card & Subsequent Fields */}
                {titleResult && (
                  <View className="mt-1">
                    <TitleCard
                      title={titleResult.title}
                      bankName={titleResult.bank.name}
                      maskedAccount={titleResult.maskedAccount}
                      rail={titleResult.rail}
                    />

                    {/* Mismatch Warning */}
                    <MismatchWarning
                      nameMatch={titleResult.nameMatch}
                      expectedName={expectedName}
                      actualTitle={titleResult.title}
                    />

                    {/* Nickname Input */}
                    <View className="mb-4">
                      <Text className="text-slate-400 text-xs font-semibold mb-1.5">
                        Nickname (for quick recognition)
                      </Text>
                      <TextInput
                        value={nickname}
                        onChangeText={setNickname}
                        maxLength={32}
                        placeholder="e.g. Usman Office"
                        placeholderTextColor="#64748B"
                        className="h-12 bg-[rgba(20,32,54,0.70)] border border-white/10 rounded-xl px-3.5 text-white text-sm font-medium"
                      />
                    </View>

                    {/* Cooling-Off Notice Card (DI-14, TRF-7) */}
                    <View className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 mb-4 flex-row items-start">
                      <Clock size={16} color="#F59E0B" className="mt-0.5 mr-2" />
                      <View className="flex-1 ml-1.5">
                        <Text className="text-[#F59E0B] font-bold text-xs">
                          New Payee Cooling-Off Notice (TRF-7)
                        </Text>
                        <Text className="text-slate-300 text-xs mt-1 leading-4">
                          For your security, new payees have a reduced limit of{' '}
                          <Text className="text-white font-bold">Rs 25,000</Text> for the first 6 hours.
                        </Text>
                      </View>
                    </View>

                    {saveError && (
                      <View className="flex-row items-center p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 mb-4">
                        <AlertCircle size={16} color="#EF4444" />
                        <Text className="text-[#EF4444] text-xs ml-2 flex-1">{saveError}</Text>
                      </View>
                    )}

                    {/* Save Button */}
                    <View className="mb-6">
                      <GradientButton
                        title="SAVE PAYEE"
                        onPress={() => handleSave()}
                        loading={saving}
                        height={50}
                        borderRadius={14}
                      />
                    </View>
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </View>
      </View>

      {/* Bank Picker Modal */}
      <BankPickerModal
        visible={bankPickerVisible}
        selectedBankCode={selectedBank?.code}
        onSelectBank={(bank) => setSelectedBank(bank)}
        onClose={() => setBankPickerVisible(false)}
      />
    </Modal>
  );
};
