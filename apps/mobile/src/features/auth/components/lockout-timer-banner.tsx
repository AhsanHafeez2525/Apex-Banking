import React from 'react';
import { View, Text } from '@/tw';
import { AlertCircle, ShieldAlert } from 'lucide-react-native';

interface LockoutTimerBannerProps {
  attemptsRemaining: number;
  maxAttempts?: number;
  lockoutActive?: boolean;
  secondsRemaining?: number;
}

export function LockoutTimerBanner({
  attemptsRemaining,
  maxAttempts = 5,
  lockoutActive = false,
  secondsRemaining = 0,
}: LockoutTimerBannerProps) {
  if (lockoutActive) {
    const minutes = Math.floor(secondsRemaining / 60);
    const secs = secondsRemaining % 60;
    const formatted = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    return (
      <View className="flex-row items-center gap-2.5 p-3 rounded-xl my-1 bg-[#EF4444]/[0.12] border border-[#EF4444]/35">
        <ShieldAlert size={18} color="#EF4444" />
        <View className="flex-1">
          <Text className="text-xs font-bold text-[#EF4444]">Account Temporarily Locked</Text>
          <Text className="text-[11px] text-slate-400 mt-0.5">
            Too many invalid attempts. Try again in{' '}
            <Text className="font-bold text-[#EF4444] font-mono">{formatted}</Text> (AUTH-1).
          </Text>
        </View>
      </View>
    );
  }

  if (attemptsRemaining < maxAttempts) {
    return (
      <View className="flex-row items-center gap-2.5 p-3 rounded-xl my-1 bg-[#F59E0B]/[0.12] border border-[#F59E0B]/35">
        <AlertCircle size={18} color="#FBBF24" />
        <View className="flex-1">
          <Text className="text-xs font-bold text-[#FBBF24]">
            {attemptsRemaining} of {maxAttempts} Attempts Remaining
          </Text>
          <Text className="text-[11px] text-slate-400 mt-0.5">
            5 consecutive failed attempts will lock your account for 30 minutes.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className="items-center py-1">
      <Text className="text-[11px] text-slate-500 text-center">
        Hardware Enclave Protected · 5 attempts before 30-min lockout
      </Text>
    </View>
  );
}
