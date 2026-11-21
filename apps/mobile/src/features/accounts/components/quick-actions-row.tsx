import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowUpRight, FileText, Smartphone, Users } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';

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
    <View style={styles.container}>
      {actions.map((act) => (
        <Pressable
          key={act.key}
          onPress={act.onPress}
          style={({ pressed }) => [
            styles.actionItem,
            pressed && styles.actionItemPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={act.label}
        >
          <View style={styles.iconCircle}>{act.icon}</View>
          <Text style={styles.actionLabel}>{act.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginVertical: 18,
    paddingHorizontal: 4,
  },
  actionItem: {
    alignItems: 'center',
    width: 76,
  },
  actionItemPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#0F1A2E',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 16,
  },
});
