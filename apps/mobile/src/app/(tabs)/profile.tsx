import React from 'react';
import { View, Text, Pressable, SafeAreaView } from '@/tw';
import { useRouter } from 'expo-router';
import { User, FileText, ChevronRight, Shield, LogOut, HelpCircle, Bell } from 'lucide-react-native';
import { secureStorage } from '@/services/secure-storage';
import { Alert } from 'react-native';

export default function ProfileTab() {
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of your account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await secureStorage.clearTokens();
            router.replace('/(auth)/welcome' as any);
          },
        },
      ],
    );
  };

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

          <Pressable
            onPress={() => router.push('/settings/notifications')}
            className="p-4 bg-slate-900/40 border border-white/[0.06] rounded-2xl mb-4 flex-row items-center justify-between active:opacity-75"
            accessibilityRole="button"
            accessibilityLabel="Notification Preferences"
          >
            <View className="flex-row items-center">
              <Bell size={18} color="#38BDF8" style={{ marginRight: 12 }} />
              <Text className="text-[14px] font-semibold text-white">Push & SMS Alerts</Text>
            </View>
            <Text className="text-[12px] font-bold text-[#38BDF8]">Always On</Text>
          </Pressable>

          {/* Help & Support (SUP-1, SUP-2, SUP-3) */}
          <Text className="text-[12px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
            Customer Support
          </Text>
          <Pressable
            onPress={() => router.push('/support')}
            className="flex-row items-center justify-between p-4 bg-slate-900/60 border border-white/[0.08] rounded-2xl active:opacity-75 mb-4"
            accessibilityRole="button"
            accessibilityLabel="Help and Support Hub"
          >
            <View className="flex-row items-center flex-1">
              <View className="w-11 h-11 rounded-xl bg-amber-950/70 border border-amber-500/25 items-center justify-center mr-3.5">
                <HelpCircle size={20} color="#F59E0B" strokeWidth={2.2} />
              </View>
              <View className="flex-1">
                <Text className="text-[15px] font-bold text-white tracking-tight">
                  Help, Complaints & Locations
                </Text>
                <Text className="text-[12px] font-medium text-slate-400 mt-0.5">
                  Search FAQs, track SBP complaints, and find 24/7 ATMs
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#94A3B8" />
          </Pressable>
          {/* Sign Out Button */}
          <Pressable
            onPress={handleLogout}
            className="flex-row items-center justify-center p-4 bg-[#361219]/70 border border-[#EF4444]/30 rounded-2xl active:opacity-75 mt-6"
            accessibilityRole="button"
            accessibilityLabel="Sign Out"
          >
            <LogOut size={18} color="#EF4444" strokeWidth={2.2} />
            <Text className="text-[15px] font-bold text-[#EF4444] ml-2">
              Sign Out
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}
