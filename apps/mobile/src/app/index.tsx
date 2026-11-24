import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useRouter } from 'expo-router';
import { secureStorage } from '@/services/secure-storage';

export default function Index() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    async function checkAuthSession() {
      try {
        const [accessToken, userProfile] = await Promise.all([
          secureStorage.getAccessToken(),
          secureStorage.getUserProfile(),
        ]);

        if (accessToken || userProfile) {
          // User already logged in -> maintain active session on app refresh / reload
          router.replace('/(tabs)/home' as any);
        } else {
          // No active session -> route to welcome/login
          router.replace('/(auth)/welcome' as any);
        }
      } catch (err) {
        console.warn('⚠️ [Session Check Error]:', err);
        router.replace('/(auth)/welcome' as any);
      } finally {
        setIsChecking(false);
      }
    }

    checkAuthSession();
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: '#080D1A', alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" color="#38BDF8" />
    </View>
  );
}
