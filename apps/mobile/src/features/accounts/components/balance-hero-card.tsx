import React, { useState } from 'react';
import { Alert, Clipboard, StyleSheet } from 'react-native';
import { View, Text, Pressable } from '@/tw';
import { AlertTriangle, Eye, EyeOff } from 'lucide-react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';

interface BalanceHeroCardProps {
  availableBalance?: string;
  ledgerBalance?: string;
  maskedIban?: string;
  fullIban?: string;
  onCopyIban?: () => void;
}

export function BalanceHeroCard({
  availableBalance = '1849250.00',
  ledgerBalance = '1899250.00',
  maskedIban = 'PK36 SCBL •• 6702',
  fullIban = 'PK36SCBL0000001123456702',
  onCopyIban,
}: BalanceHeroCardProps) {
  const [isVisible, setIsVisible] = useState(true);

  const formatAmount = (val: string) => {
    const num = parseFloat(val);
    if (isNaN(num)) return val;
    return num.toLocaleString('en-PK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formattedAvailable = formatAmount(availableBalance);
  const formattedLedger = formatAmount(ledgerBalance);

  // Split into whole and decimal parts for styling ".00"
  const [wholePart, decimalPart] = formattedAvailable.split('.');

  const handleCopy = () => {
    Clipboard.setString(fullIban);
    if (onCopyIban) {
      onCopyIban();
    } else {
      Alert.alert('IBAN Copied', `${fullIban} copied to clipboard.`);
    }
  };

  return (
    <View className="rounded-[22px] px-5 pt-[18px] pb-5 border border-[#38BDF8]/25 relative overflow-hidden bg-[#0A1526] shadow-xl shadow-black">
      {/* Background SVG Grid Pattern & Gradient */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="heroCardBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#0F1F38" stopOpacity="0.90" />
              <Stop offset="50%" stopColor="#0A162B" stopOpacity="0.94" />
              <Stop offset="100%" stopColor="#08101E" stopOpacity="0.98" />
            </LinearGradient>
            <Pattern id="dotGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <Circle cx="10" cy="10" r="1.2" fill="#38BDF8" fillOpacity="0.10" />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" rx={22} fill="url(#heroCardBg)" />
          <Rect width="100%" height="100%" rx={22} fill="url(#dotGrid)" />
        </Svg>
      </View>

      {/* Top Header Row: Label & Eye Toggle */}
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-[11px] font-bold text-slate-400 tracking-[1.2px]">AVAILABLE BALANCE</Text>
        <Pressable
          onPress={() => setIsVisible((v) => !v)}
          className="p-1.5 rounded-full active:opacity-70"
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={isVisible ? 'Hide balance' : 'Show balance'}
        >
          {isVisible ? (
            <Eye size={18} color="#94A3B8" />
          ) : (
            <EyeOff size={18} color="#94A3B8" />
          )}
        </Pressable>
      </View>

      {/* Main Available Balance */}
      <View className="my-1.5 pt-2 pb-1 justify-center">
        {isVisible ? (
          <Text className="text-[34px] font-extrabold text-white tracking-tight leading-[48px]">
            <Text className="text-[24px] font-bold text-white">Rs </Text>
            {wholePart}
            <Text className="text-[22px] font-bold text-slate-400">.{decimalPart || '00'}</Text>
          </Text>
        ) : (
          <Text className="text-[30px] font-bold text-slate-400 tracking-wider leading-[44px]">
            Rs ••••••••••
          </Text>
        )}
      </View>

      {/* Sub-Balance (Ledger) & Masked IBAN */}
      <View className="flex-row items-center justify-between mt-2.5 mb-1">
        <Text className="text-[13px] font-normal text-slate-400 leading-5">
          Ledger: {isVisible ? `Rs ${formattedLedger}` : 'Rs ••••••'} ·{' '}
          <Text className="font-bold text-[#38BDF8]" onPress={handleCopy}>
            {maskedIban}
          </Text>
        </Text>

        {/* Small Amber Warning Icon on Right */}
        <View className="w-4 h-4 rounded-full bg-[#F59E0B]/15 items-center justify-center">
          <AlertTriangle size={12} color="#F59E0B" fill="#F59E0B" />
        </View>
      </View>

      {/* Glowing Ambient Cyan Wave Line across bottom */}
      <View className="w-full h-6 mt-1 opacity-90" pointerEvents="none">
        <Svg width="100%" height={24} viewBox="0 0 300 24" fill="none">
          <Path
            d="M 5 16 C 50 6, 80 20, 140 10 C 190 2, 230 18, 295 12"
            stroke="#0284C7"
            strokeWidth={2.6}
            strokeLinecap="round"
          />
        </Svg>
      </View>
    </View>
  );
}
