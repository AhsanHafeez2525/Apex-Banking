import React from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { View, Text, Pressable } from '@/tw';
import {
  ArrowLeft,
  ShieldCheck,
  Zap,
  Smartphone,
  Lock,
} from 'lucide-react-native';

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-[#080D1A]">
      {/* Header */}
      <View
        style={{ paddingTop: Math.max(insets.top + 8, 48) }}
        className="px-4 pb-3 flex-row items-center gap-3 border-b border-white/5 bg-[#080D1A]"
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          className="w-9 h-9 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
        >
          <ArrowLeft size={18} color="#FFFFFF" />
        </Pressable>
        <Text className="text-xl font-black text-white">
          Notification Preferences
        </Text>
      </View>

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        {/* Security Rule Card */}
        <View className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-4">
          <View className="flex-row items-center gap-2 mb-2">
            <Lock size={16} color="#38BDF8" />
            <Text className="text-xs font-bold text-white uppercase tracking-wider">
              Mandatory Security Delivery (SBP Rules)
            </Text>
          </View>
          <Text className="text-xs text-[#CBD5E1]" style={{ lineHeight: 18 }}>
            State Bank of Pakistan regulatory guidelines require real-time push and SMS delivery for all money-movement transactions and security events. These alerts cannot be disabled.
          </Text>
        </View>

        {/* Channels Table */}
        <View className="bg-[#142036]/50 border border-white/10 rounded-2xl p-4 mb-4">
          <Text className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider mb-3">
            Active Alert Channels
          </Text>

          {/* Transaction Alerts */}
          <View className="flex-row items-center justify-between py-3 border-b border-white/5">
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View className="w-8 h-8 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 items-center justify-center">
                <Zap size={16} color="#10B981" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white">
                  Transaction Alerts
                </Text>
                <Text className="text-[11px] text-[#94A3B8]">
                  Instant push & SMS for every debit and credit
                </Text>
              </View>
            </View>
            <View className="bg-[#10B981]/15 border border-[#10B981]/30 px-2 py-0.5 rounded-full">
              <Text className="text-[10px] font-bold text-[#10B981] uppercase">
                ALWAYS ON
              </Text>
            </View>
          </View>

          {/* Security Alerts */}
          <View className="flex-row items-center justify-between py-3 border-b border-white/5">
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View className="w-8 h-8 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/30 items-center justify-center">
                <ShieldCheck size={16} color="#38BDF8" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white">
                  Security & Auth Alerts
                </Text>
                <Text className="text-[11px] text-[#94A3B8]">
                  PIN changes, device binding, card controls, limit changes
                </Text>
              </View>
            </View>
            <View className="bg-[#10B981]/15 border border-[#10B981]/30 px-2 py-0.5 rounded-full">
              <Text className="text-[10px] font-bold text-[#10B981] uppercase">
                ALWAYS ON
              </Text>
            </View>
          </View>

          {/* Push Notifications Status */}
          <View className="flex-row items-center justify-between pt-3">
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View className="w-8 h-8 rounded-full bg-white/10 items-center justify-center">
                <Smartphone size={16} color="#FFFFFF" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white">
                  Push Notifications
                </Text>
                <Text className="text-[11px] text-[#94A3B8]">
                  Active for iPhone 16 Pro
                </Text>
              </View>
            </View>
            <View className="bg-[#38BDF8]/15 border border-[#38BDF8]/30 px-2 py-0.5 rounded-full">
              <Text className="text-[10px] font-bold text-[#38BDF8] uppercase">
                ENABLED
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
