import React from 'react';
import { View, Text, Pressable, SafeAreaView } from '@/tw';
import { useRouter } from 'expo-router';
import { User, FileText, ChevronRight, Shield, Bell, HelpCircle } from 'lucide-react-native';

export default function ProfileTab() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-[#080D1A]">
      <SafeAreaView className="flex-1">
        <View className="px-5 pt-4 pb-2">
          <Text className="text-[24px] font-bold text-white tracking-tight">
            Profile & Settings
          </Text>
          <Text className="text-[13px] font-medium text-slate-400 mt-0.5">
            Muhammad Hamza · Customer ID: PK-849201
          </Text>
        </View>

        <View className="p-5">
          {/* Official e-Statements Row (MVP Phase 1) */}
          <Text className="text-[12px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
            Documents & Statements
          </Text>
          <Pressable
            onPress={() => router.push('/statements')}
            className="flex-row items-center justify-between p-4 bg-slate-900/60 border border-white/[0.08] rounded-2xl active:opacity-75 mb-4"
            accessibilityRole="button"
            accessibilityLabel="Open e-Statements"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 rounded-xl bg-cyan-950/70 border border-cyan-500/25 items-center justify-center mr-3.5">
                <FileText size={20} color="#38BDF8" strokeWidth={2.2} />
              </View>
              <View className="flex-1">
                <Text className="text-[15px] font-bold text-white tracking-tight">
                  e-Statements (PDF)
                </Text>
                <Text className="text-[12px] font-medium text-slate-400 mt-0.5">
                  Download or share past 24 months official bank records
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#94A3B8" />
          </Pressable>

          {/* Account Security */}
          <Text className="text-[12px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
            Security & Controls
          </Text>
          <View className="p-4 bg-slate-900/40 border border-white/[0.06] rounded-2xl mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Shield size={18} color="#10B981" style={{ marginRight: 12 }} />
              <Text className="text-[14px] font-semibold text-white">Biometric & Device Binding</Text>
            </View>
            <Text className="text-[12px] font-bold text-[#10B981]">Active</Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
