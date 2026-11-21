import React from 'react';
import { View, Text, Pressable } from '@/tw';
import { ArrowUpRight, FileText, Smartphone, Users } from 'lucide-react-native';

interface QuickActionsRowProps {
  onSendMoney?: () => void;
  onPayBills?: () => void;
  onTopUp?: () => void;
  onBeneficiaries?: () => void;
}

export function QuickActionsRow({
  onSendMoney,
  onPayBills,
  onTopUp,
  onBeneficiaries,
}: QuickActionsRowProps) {
  const actions = [
    {
      key: 'send',
      label: 'Send Money',
      icon: <ArrowUpRight size={22} color="#38BDF8" strokeWidth={2.4} />,
      onPress: onSendMoney,
    },
    {
      key: 'bills',
      label: 'Pay Bills',
      icon: <FileText size={22} color="#38BDF8" strokeWidth={2.2} />,
      onPress: onPayBills,
    },
    {
      key: 'topup',
      label: 'Top-Up',
      icon: <Smartphone size={22} color="#38BDF8" strokeWidth={2.2} />,
      onPress: onTopUp,
    },
    {
      key: 'beneficiaries',
      label: 'Beneficiaries',
      icon: <Users size={22} color="#38BDF8" strokeWidth={2.2} />,
      onPress: onBeneficiaries,
    },
  ];

  return (
    <View className="flex-row justify-between items-start my-[18px] px-1">
      {actions.map((act) => (
        <Pressable
          key={act.key}
          onPress={act.onPress}
          className="items-center w-[76px] active:opacity-75"
          accessibilityRole="button"
          accessibilityLabel={act.label}
        >
          <View className="w-[58px] h-[58px] rounded-full bg-[#0F1A2E] border border-[#38BDF8]/20 items-center justify-center mb-2 shadow-md shadow-[#0284C7]/15">
            {act.icon}
          </View>
          <Text className="text-xs font-medium text-slate-400 text-center leading-4">
            {act.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
