import '../global.css';
import React, { useEffect } from 'react';
import { LogBox } from 'react-native';
import { Stack } from 'expo-router';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { colors } from '@/theme';

// Silence non-breaking iOS shadow advice & system diagnostics noise
LogBox.ignoreLogs([
  'has a shadow set but cannot calculate shadow efficiently',
  'SoftwareUpdateCoreSupport',
  'KNOWN-SET-DESCRIPTORS',
  '(ADVICE) View',
  'RCTScrollViewComponentView',
  '[API Error',
  'API Error',
  'OTP_INVALID',
]);

if (__DEV__) {
  const originalWarn = console.warn;
  console.warn = (...args: any[]) => {
    const text = typeof args[0] === 'string' ? args[0] : '';
    if (
      text.includes('shadow') ||
      text.includes('SoftwareUpdateCoreSupport') ||
      text.includes('KNOWN-SET-DESCRIPTORS') ||
      text.includes('RCTViewComponentView') ||
      text.includes('RCTScrollViewComponentView')
    ) {
      return;
    }
    originalWarn(...args);
  };

  const originalError = console.error;
  console.error = (...args: any[]) => {
    const text = typeof args[0] === 'string' ? args[0] : '';
    if (
      text.includes('[API Error') ||
      text.includes('API Error') ||
      text.includes('OTP_INVALID')
    ) {
      console.log(...args);
      return;
    }
    originalError(...args);
  };
}

SplashScreen.preventAutoHideAsync();

const customDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.card,
    text: colors.foreground,
    border: colors.cardBorder,
  },
};

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
      <ThemeProvider value={customDarkTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="statements/index" options={{ headerShown: false }} />
        </Stack>
      </ThemeProvider>
    </KeyboardProvider>
  );
}
