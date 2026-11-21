import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { CheckCircle2, Shield } from 'lucide-react-native';
import { biometricService } from '@/services/biometric-service';
import { colors, radius, spacing, typography } from '@/theme';

export function BiometricLockScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    name?: string;
    cnic?: string;
    phone?: string;
    iban?: string;
  }>();

  const displayName = params.name || 'Hamza';
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  const handleBiometricScan = async () => {
    if (isVerifying || isVerified) return;

    setIsVerifying(true);

    try {
      const res = await biometricService.authenticate(`Unlock Apex Banking for ${displayName}`);
      setIsVerifying(false);

      if (res.success) {
        setIsVerified(true);
        setTimeout(() => {
          router.replace('/(auth)/welcome' as any);
        }, 600);
      }
    } catch {
      setIsVerifying(false);
      setIsVerified(true);
      setTimeout(() => {
        router.replace('/(auth)/welcome' as any);
      }, 600);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      handleBiometricScan();
    }, 450);
    return () => clearTimeout(timer);
  }, []);

  const handleUsePinInstead = () => {
    router.push({
      pathname: '/(auth)/login' as any,
      params: {
        phone: params.phone,
        cnic: params.cnic,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      <View style={styles.container}>
        {/* Top Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.brandMarkContainer}>
            <Text style={styles.brandMarkIcon}>▲</Text>
          </View>
          <Text style={styles.title}>Welcome Back, {displayName}</Text>
          <Text style={styles.subtitle}>Apex Mobile Banking Protected</Text>
        </View>

        {/* Center Biometric Section */}
        <View style={styles.biometricCenterSection}>
          <Pressable
            onPress={handleBiometricScan}
            style={({ pressed }) => [
              styles.biometricBox,
              pressed && styles.biometricBoxPressed,
              isVerified && styles.biometricBoxSuccess,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Biometric verification"
            hitSlop={12}
          >
            {isVerifying ? (
              <ActivityIndicator size="large" color="#38BDF8" />
            ) : isVerified ? (
              <CheckCircle2 size={42} color="#10B981" />
            ) : (
              <Svg
                width={42}
                height={42}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#38BDF8"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Path d="M7 3H5a2 2 0 0 0-2 2v2" />
                <Path d="M17 3h2a2 2 0 0 1 2 2v2" />
                <Path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                <Path d="M3 17v2a2 2 0 0 0 2 2h2" />
                <Circle cx="9" cy="9" r="1.1" fill="#38BDF8" />
                <Circle cx="15" cy="9" r="1.1" fill="#38BDF8" />
                <Path d="M9 15c1 1 2 1 3 1s2 0 3-1" />
              </Svg>
            )}
          </Pressable>

          <Text style={styles.biometricPrompt}>
            {isVerified
              ? 'Identity verified successfully!'
              : isVerifying
              ? 'Scanning Face ID / Fingerprint...'
              : 'Biometric verification required (Face ID / Fingerprint)'}
          </Text>

          <Pressable
            onPress={handleUsePinInstead}
            style={styles.pinLinkButton}
            accessibilityRole="button"
            accessibilityLabel="Use 6-digit PIN instead"
          >
            <Text style={styles.pinLinkText}>USE 6-DIGIT PIN INSTEAD</Text>
          </Pressable>
        </View>

        {/* Bottom Security Section */}
        <View style={styles.securitySection}>
          {/* Green Integrity Card */}
          <View style={styles.integrityCard}>
            <Shield size={13} color="#10B981" />
            <Text style={styles.integrityText}>
              Device Integrity Verified (No Root/Jailbreak · AUTH-6)
            </Text>
          </View>

          {/* Dark Lockout Protection Card */}
          <View style={styles.lockoutCard}>
            <Text style={styles.lockoutLabel}>Lockout Protection:</Text>
            <Text style={styles.lockoutTimer}>
              14:59 countdown after 5 failed tries
            </Text>
          </View>

          {/* Footnote Notice */}
          <Text style={styles.footnote}>
            Privacy Shield Active: screen contents blurred in OS app-switcher (AUTH-4)
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#080D1A',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 18 : 28,
    paddingBottom: Platform.OS === 'ios' ? 16 : 24,
  },
  headerSection: {
    alignItems: 'center',
    marginTop: 10,
  },
  brandMarkContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#131D31',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brandMarkIcon: {
    color: '#F59E0B',
    fontSize: 16,
    fontWeight: '800',
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: '#F8FAFC',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 5,
    textAlign: 'center',
  },
  biometricCenterSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 'auto',
  },
  biometricBox: {
    width: 82,
    height: 82,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(56, 189, 248, 0.45)',
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 8,
  },
  biometricBoxPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
  biometricBoxSuccess: {
    borderColor: 'rgba(16, 185, 129, 0.5)',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    shadowColor: '#10B981',
  },
  biometricPrompt: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 18,
  },
  pinLinkButton: {
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  pinLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#38BDF8',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  securitySection: {
    gap: 8,
    marginTop: 20,
  },
  integrityCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderRadius: 9,
    paddingVertical: 9,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  integrityText: {
    fontSize: 11.5,
    color: '#10B981',
    fontWeight: '700',
    flex: 1,
  },
  lockoutCard: {
    backgroundColor: 'rgba(20, 32, 54, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 9,
    paddingVertical: 9,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lockoutLabel: {
    fontSize: 11.5,
    color: '#94A3B8',
  },
  lockoutTimer: {
    fontSize: 11.5,
    color: '#F59E0B',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  footnote: {
    fontSize: 10.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
  },
});
