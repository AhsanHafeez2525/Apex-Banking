import React from 'react';
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { CreditCard, ShieldCheck, Zap } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop, Polygon } from 'react-native-svg';

interface WelcomeScreenProps {
  partnerBankName?: string;
}

export function WelcomeScreen({
  partnerBankName = '[Partner Bank Ltd]',
}: WelcomeScreenProps) {
  const router = useRouter();

  const handleOpenAccount = () => {
    router.push('/(onboarding)/phone' as any);
  };

  const handleLogin = () => {
    router.push('/(auth)/login' as any);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Ambient Top Glow Gradient matching Image 1 */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="ambientGlow"
              cx="50%"
              cy="20%"
              rx="65%"
              ry="28%"
              fx="50%"
              fy="20%"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
              <Stop offset="45%" stopColor="#F59E0B" stopOpacity="0.10" />
              <Stop offset="85%" stopColor="#080D1A" stopOpacity="0.0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambientGlow)" />
        </Svg>
      </View>

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          {/* Header Branding with generous top spacing */}
          <View style={styles.brandSection}>
            {/* Prominent Specular Aura Logo Badge */}
            <View style={styles.logoBadgeContainer}>
              <View style={styles.logoBadge}>
                <Svg width={36} height={36} viewBox="0 0 24 24">
                  <Polygon points="12,3 22,20 2,20" fill="#F59E0B" />
                </Svg>
              </View>
            </View>

            <Text style={styles.brandTitle}>APEX BANKING</Text>
            <Text style={styles.brandSubtitle}>
              Next-Generation Banking Built on Institutional{'\n'}Trust
            </Text>
          </View>

          {/* Value Propositions Cards with increased height and typography */}
          <View style={styles.cardsSection}>
            {/* Card 1: Instant Raast */}
            <View style={styles.featureCard}>
              <View style={[styles.iconBox, styles.iconBoxAmber]}>
                <Zap size={22} color="#F59E0B" strokeWidth={2.4} />
              </View>
              <View style={styles.cardTextCol}>
                <Text style={styles.cardTitle}>Instant Raast P2P Rails</Text>
                <Text style={styles.cardSubtitle}>
                  Free instant transfers to any Pakistani bank
                </Text>
              </View>
            </View>

            {/* Card 2: NADRA Biometric */}
            <View style={styles.featureCard}>
              <View style={[styles.iconBox, styles.iconBoxEmerald]}>
                <ShieldCheck size={22} color="#10B981" strokeWidth={2.4} />
              </View>
              <View style={styles.cardTextCol}>
                <Text style={styles.cardTitle}>NADRA Biometric Onboarding</Text>
                <Text style={styles.cardSubtitle}>
                  Open an account in under 10 minutes
                </Text>
              </View>
            </View>

            {/* Card 3: Debit Card Controls */}
            <View style={styles.featureCard}>
              <View style={[styles.iconBox, styles.iconBoxCyan]}>
                <CreditCard size={22} color="#38BDF8" strokeWidth={2.4} />
              </View>
              <View style={styles.cardTextCol}>
                <Text style={styles.cardTitle}>Debit Card Controls</Text>
                <Text style={styles.cardSubtitle}>
                  Freeze, limits and alerts in one tap
                </Text>
              </View>
            </View>
          </View>

          {/* Action CTAs & Regulatory Footer */}
          <View style={styles.actionSection}>
            <Pressable
              onPress={handleOpenAccount}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Open a new account"
            >
              <Text style={styles.primaryButtonText}>OPEN A NEW ACCOUNT</Text>
            </Pressable>

            <Pressable
              onPress={handleLogin}
              style={styles.loginRow}
              accessibilityRole="button"
              accessibilityLabel="I already have an account, log in"
            >
              <Text style={styles.loginTextRegular}>
                I already have an account ·{' '}
                <Text style={styles.loginTextGold}>Log in</Text>
              </Text>
            </Pressable>

            <Text style={styles.regulatoryText}>
              Banking services provided by {partnerBankName}, licensed by{'\n'}the
              State Bank of Pakistan.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#080D1A',
  },
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    justifyContent: 'space-between',
  },
  brandSection: {
    alignItems: 'center',
    marginTop: 24, // Generous top spacing from dynamic island
  },
  logoBadgeContainer: {
    marginBottom: 20,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.65,
    shadowRadius: 30,
    elevation: 12,
  },
  logoBadge: {
    width: 82, // Increased logo size
    height: 82,
    borderRadius: 24,
    backgroundColor: 'rgba(28, 22, 16, 0.90)',
    borderWidth: 1.8,
    borderColor: 'rgba(245, 158, 11, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 27, // Increased title size
    lineHeight: 33,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  brandSubtitle: {
    fontSize: 15, // Increased desc size
    lineHeight: 21,
    fontWeight: '500',
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
  },
  cardsSection: {
    gap: 12,
    marginVertical: 14,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    backgroundColor: 'rgba(16, 26, 46, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    paddingVertical: 16, // Increased card height
    paddingHorizontal: 16,
  },
  iconBox: {
    width: 46, // Increased icon box
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1,
  },
  iconBoxAmber: {
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderColor: 'rgba(245, 158, 11, 0.28)',
  },
  iconBoxEmerald: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderColor: 'rgba(16, 185, 129, 0.28)',
  },
  iconBoxCyan: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: 'rgba(56, 189, 248, 0.28)',
  },
  cardTextCol: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16, // Increased card title
    lineHeight: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardSubtitle: {
    fontSize: 13, // Increased card subtitle
    lineHeight: 17,
    fontWeight: '400',
    color: '#94A3B8',
    marginTop: 3,
  },
  actionSection: {
    alignItems: 'center',
    width: '100%',
    paddingBottom: 2,
  },
  primaryButton: {
    width: '100%',
    height: 54, // Full CTA height
    backgroundColor: '#F59E0B',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.50,
    shadowRadius: 20,
    elevation: 8,
  },
  primaryButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#090E17',
    letterSpacing: 0.6,
  },
  loginRow: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  loginTextRegular: {
    fontSize: 14.5, // Increased already have account text
    color: '#CBD5E1',
    fontWeight: '500',
  },
  loginTextGold: {
    color: '#F59E0B',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  regulatoryText: {
    fontSize: 11.8, // Increased Banking services text
    lineHeight: 17,
    color: '#718096',
    textAlign: 'center',
    marginTop: 4,
  },
});
