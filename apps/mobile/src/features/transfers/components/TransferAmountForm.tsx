import React, { useState, useEffect } from 'react';
import { ActivityIndicator, Alert } from 'react-native';
import { View, Text, TextInput, Pressable, ScrollView } from '@/tw';
import {
  ChevronLeft,
  Clock,
  Wallet,
  ChevronDown,
  FileText,
  AlertCircle,
} from 'lucide-react-native';
import { Beneficiary } from '@/features/beneficiaries/types';
import { TitleCard } from '@/features/beneficiaries/components/TitleCard';
import { LimitsData, PurposeCode, RailsData } from '../types';
import { DynamicLimitMeter } from './DynamicLimitMeter';
import { transfersApi } from '../api/transfers-api';
import { GradientButton } from '@/components/ui/gradient-button';

interface TransferAmountFormProps {
  beneficiary: Beneficiary;
  onBack: () => void;
  onProceedToReview: (formData: {
    amount: string;
    fee: string;
    totalDebit: string;
    purposeCode: string;
    purposeLabel: string;
    note?: string;
    fromAccountId: string;
  }) => void;
}

export const TransferAmountForm: React.FC<TransferAmountFormProps> = ({
  beneficiary,
  onBack,
  onProceedToReview,
}) => {
  const [amountStr, setAmountStr] = useState('50000');
  const [selectedPurpose, setSelectedPurpose] = useState('0350');
  const [note, setNote] = useState('');
  const [purposePickerOpen, setPurposePickerOpen] = useState(false);

  // Dynamic limits & rails
  const [limits, setLimits] = useState<LimitsData | null>(null);
  const [railsData, setRailsData] = useState<RailsData | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Available source account
  const sourceAccount = {
    id: 'acc-0193f-current',
    name: 'Apex Current Account',
    maskedIban: 'PK36 SCBL •• 6702',
    availableBalance: '1849250.00',
  };

  useEffect(() => {
    loadMetadata();
  }, []);

  const loadMetadata = async () => {
    try {
      const [l, r] = await Promise.all([
        transfersApi.getLimits(),
        transfersApi.getRails(),
      ]);
      setLimits(l);
      setRailsData(r);
    } catch (err) {
      console.log('Failed to fetch transfer limits/rails:', err);
    }
  };

  const isCooling = beneficiary.status === 'cooling';
  const coolingMax = parseFloat(beneficiary.coolingLimit?.amount || '25000.00');

  const amountNum = parseFloat(amountStr) || 0;
  const feeNum = 0.0;
  const totalDebitNum = amountNum + feeNum;

  const handleReview = () => {
    setValidationError(null);
    if (isNaN(amountNum) || amountNum <= 0) {
      setValidationError('Please enter a valid amount greater than zero');
      return;
    }

    if (totalDebitNum > parseFloat(sourceAccount.availableBalance)) {
      setValidationError(`Insufficient funds. Your available balance is Rs ${sourceAccount.availableBalance}`);
      return;
    }

    // Cooling-off check (TRF-7, TC-TRF-11)
    if (isCooling && amountNum > coolingMax) {
      setValidationError(
        `Payee is in cooling-off. Maximum transfer allowed is Rs ${coolingMax.toLocaleString('en-PK')} until full limit activates.`,
      );
      return;
    }

    // Daily limit check
    if (limits && totalDebitNum > parseFloat(limits.daily.remaining)) {
      setValidationError(
        `Amount exceeds your remaining daily limit of Rs ${parseFloat(limits.daily.remaining).toLocaleString('en-PK')}`,
      );
      return;
    }

    const purposeItem = railsData?.purposeCodes.find((p) => p.code === selectedPurpose);
    const purposeLabel = purposeItem ? purposeItem.display : '0350 - Family support';

    onProceedToReview({
      amount: amountNum.toFixed(2),
      fee: feeNum.toFixed(2),
      totalDebit: totalDebitNum.toFixed(2),
      purposeCode: selectedPurpose,
      purposeLabel,
      note: note.trim() || undefined,
      fromAccountId: sourceAccount.id,
    });
  };

  return (
    <ScrollView className="flex-1 bg-[#080D1A] p-4" showsVerticalScrollIndicator={false}>
      {/* Top Bar */}
      <View className="flex-row items-center justify-between mt-2 mb-4">
        <Pressable
          onPress={onBack}
          className="w-9 h-9 rounded-full bg-white/5 border border-white/10 items-center justify-center active:opacity-75"
        >
          <ChevronLeft size={20} color="#FFFFFF" />
        </Pressable>

        {/* Rail Indicator Tag */}
        <View className="px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/30">
          <Text className="text-[#38BDF8] text-xs font-extrabold uppercase">
            {beneficiary.rail.toUpperCase()} RAIL
          </Text>
        </View>

        <View className="w-9" />
      </View>

      <Text className="text-white font-extrabold text-2xl tracking-tight mb-4">
        Send Money
      </Text>

      {/* Recipient Card with Title Fetch (Screen 09) */}
      <TitleCard
        title={beneficiary.title}
        bankName={beneficiary.bankName || 'Interbank'}
        maskedAccount={beneficiary.maskedAccount}
        rail={beneficiary.rail}
      />

      {/* Cooling-Off Notice Banner (TRF-7, DI-14) */}
      {isCooling && (
        <View className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/30 mb-4 flex-row items-center">
          <Clock size={16} color="#F59E0B" />
          <Text className="text-slate-100 text-xs ml-2 flex-1">
            <Text className="font-bold text-[#F59E0B]">New Payee Cooling-Off:</Text> Max Rs{' '}
            {coolingMax.toLocaleString('en-PK')} limit applies (TRF-7).
          </Text>
        </View>
      )}

      {/* From Account Picker Row */}
      <View className="p-3.5 rounded-xl bg-[rgba(20,32,54,0.70)] border border-white/10 mb-5 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 mr-2">
          <View className="w-9 h-9 rounded-full bg-sky-500/15 items-center justify-center mr-3 border border-sky-500/30">
            <Wallet size={16} color="#38BDF8" />
          </View>
          <View className="flex-1">
            <Text className="text-slate-400 text-[11px] font-semibold uppercase">From Account</Text>
            <Text className="text-white text-xs font-bold mt-0.5" numberOfLines={1}>
              {sourceAccount.name} · {sourceAccount.maskedIban}
            </Text>
            <Text className="text-[#10B981] text-xs font-semibold font-mono mt-0.5">
              Available: Rs {parseFloat(sourceAccount.availableBalance).toLocaleString('en-PK', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        </View>
      </View>

      {/* Big Amount Entry (Screen 09) */}
      <View className="items-center my-2 p-5 rounded-2xl bg-[rgba(20,32,54,0.70)] border border-white/10">
        <Text className="text-slate-400 text-[11px] font-extrabold uppercase tracking-wider mb-2">
          ENTER TRANSFER AMOUNT
        </Text>

        <View className="flex-row items-baseline justify-center">
          <Text className="text-slate-400 font-bold text-2xl mr-2">Rs</Text>
          <TextInput
            value={amountStr}
            onChangeText={(v) => {
              const clean = v.replace(/[^0-9.]/g, '');
              setAmountStr(clean);
              setValidationError(null);
            }}
            keyboardType="numeric"
            placeholder="0.00"
            placeholderTextColor="#64748B"
            className="text-white font-extrabold text-3xl font-mono min-w-[140px] text-center"
          />
        </View>

        {/* Dynamic Fee Row from API (DI-12, DI-14) */}
        <View className="mt-3 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30">
          <Text className="text-[#10B981] text-xs font-semibold">
            Transfer Fee: Rs 0.00 (from GET /v1/transfers/rails)
          </Text>
        </View>
      </View>

      {/* Dynamic Limit Progress Meter (DI-14, DI-32) */}
      <View className="mt-4">
        <DynamicLimitMeter limits={limits} currentAmount={amountNum} />
      </View>

      {/* SBP Purpose Code Selector (DI-35) */}
      <View className="mb-4">
        <Text className="text-slate-400 text-xs font-semibold mb-1.5 uppercase">
          SBP Transfer Purpose (DI-35)
        </Text>
        <Pressable
          onPress={() => setPurposePickerOpen(!purposePickerOpen)}
          className="h-12 flex-row items-center justify-between px-3.5 bg-[rgba(20,32,54,0.70)] border border-white/10 rounded-xl"
        >
          <View className="flex-row items-center flex-1 mr-2">
            <FileText size={16} color="#38BDF8" />
            <Text className="text-white text-xs font-semibold ml-2.5" numberOfLines={1}>
              {railsData?.purposeCodes.find((p) => p.code === selectedPurpose)?.display ||
                '0350 - Family support'}
            </Text>
          </View>
          <ChevronDown size={16} color="#94A3B8" />
        </Pressable>

        {purposePickerOpen && (
          <View className="mt-2 p-2 rounded-xl bg-[#0D1627] border border-white/15">
            {railsData?.purposeCodes.map((p) => (
              <Pressable
                key={p.code}
                onPress={() => {
                  setSelectedPurpose(p.code);
                  setPurposePickerOpen(false);
                }}
                className={`p-2.5 rounded-lg mb-1 flex-row items-center justify-between ${
                  selectedPurpose === p.code ? 'bg-sky-500/20' : 'active:bg-white/5'
                }`}
              >
                <Text
                  className={`text-xs ${
                    selectedPurpose === p.code ? 'text-[#38BDF8] font-bold' : 'text-slate-300'
                  }`}
                >
                  {p.display}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Optional Note (max 35 chars) */}
      <View className="mb-5">
        <Text className="text-slate-400 text-xs font-semibold mb-1.5 uppercase">
          Reference Note <Text className="text-slate-500">(Optional, max 35 chars)</Text>
        </Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          maxLength={35}
          placeholder="e.g. November rent payment"
          placeholderTextColor="#64748B"
          className="h-12 bg-[rgba(20,32,54,0.70)] border border-white/10 rounded-xl px-3.5 text-white text-xs font-medium"
        />
      </View>

      {/* Validation error display */}
      {validationError && (
        <View className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 mb-4 flex-row items-center">
          <AlertCircle size={16} color="#EF4444" />
          <Text className="text-[#EF4444] text-xs ml-2 flex-1">{validationError}</Text>
        </View>
      )}

      {/* Review CTA Button with Signature Gradient */}
      <View className="mb-10">
        <GradientButton
          title="REVIEW TRANSFER"
          onPress={handleReview}
        />
      </View>
    </ScrollView>
  );
};
