import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '@/theme';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="phone" />
      <Stack.Screen name="otp" />
      <Stack.Screen name="otp-locked" options={{ gestureEnabled: false }} />
      <Stack.Screen name="scan-cnic" />
      <Stack.Screen name="liveness-pin" />
    </Stack>
  );
}
