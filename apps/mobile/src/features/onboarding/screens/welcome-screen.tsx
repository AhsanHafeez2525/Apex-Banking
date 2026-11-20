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
import { colors, radius, spacing, typography } from '@/theme';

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
    // Phase 1 navigation or feedback
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      <View style={styles.container}>
        {/* Top Header & Brand Identity */}
        <View style={styles.headerSection}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoSymbol}>▲</Text>
          </View>
          <Text style={styles.brandTitle}>APEX BANKING</Text>
          <Text style={styles.brandSubtitle}>
            Next-Generation Banking Built on Institutional Trust
          </Text>
        </View>

        {/* Phase 1 Value Props Cards (Aligned with DI-09 & DI-28) */}
        <View style={styles.valuePropsSection}>
          <View style={styles.valuePropCard}>
            <View style={[styles.iconBox, { backgroundColor: colors.accentGoldLight }]}>
              <Zap size={16} color={colors.accentGold} strokeWidth={2.5} />
            </View>
            <View style={styles.valuePropText}>
              <Text style={styles.propTitle}>Instant Raast P2P Rails</Text>
              <Text style={styles.propSubtitle}>
                Free instant transfers to any Pakistani bank
              </Text>
            </View>
          </View>

          <View style={styles.valuePropCard}>
            <View style={[styles.iconBox, { backgroundColor: colors.successLight }]}>
              <ShieldCheck size={16} color={colors.success} strokeWidth={2.5} />
            </View>
            <View style={styles.valuePropText}>
              <Text style={styles.propTitle}>NADRA Biometric Onboarding</Text>
              <Text style={styles.propSubtitle}>
                Open an account in under 10 minutes
              </Text>
            </View>
          </View>

          <View style={styles.valuePropCard}>
            <View style={[styles.iconBox, { backgroundColor: colors.accentCyanLight }]}>
              <CreditCard size={16} color={colors.accentCyan} strokeWidth={2.5} />
            </View>
            <View style={styles.valuePropText}>
              <Text style={styles.propTitle}>Debit Card Controls</Text>
              <Text style={styles.propSubtitle}>
                Freeze, limits and alerts in one tap
              </Text>
            </View>
          </View>
        </View>

        {/* Bottom CTAs & Regulatory Notice */}
        <View style={styles.footerSection}>
          <Pressable
            onPress={handleOpenAccount}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.primaryBtnPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Open a new account"
          >
            <Text style={styles.primaryBtnText}>OPEN A NEW ACCOUNT</Text>
          </Pressable>

          <Pressable
            onPress={handleLogin}
            style={styles.secondaryBtn}
            accessibilityRole="button"
            accessibilityLabel="I already have an account, log in"
          >
            <Text style={styles.secondaryBtnText}>
              I already have an account ·{' '}
              <Text style={styles.secondaryBtnHighlight}>Log in</Text>
            </Text>
          </Pressable>

          {/* SBP Regulatory Compliance Notice (DI-33) */}
          <Text style={styles.regulatoryText}>
            Banking services provided by {partnerBankName}, licensed by the State
            Bank of Pakistan.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    justifyContent: 'space-between',
  },
  headerSection: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    shadowColor: colors.accentGold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  logoSymbol: {
    fontSize: 28,
    color: colors.accentGold,
    fontWeight: '900',
  },
  brandTitle: {
    ...typography.display,
    color: colors.foreground,
    textAlign: 'center',
  },
  brandSubtitle: {
    ...typography.subhead,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  valuePropsSection: {
    gap: spacing.sm,
    marginVertical: spacing.lg,
  },
  valuePropCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  valuePropText: {
    flex: 1,
  },
  propTitle: {
    ...typography.headline,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  propSubtitle: {
    ...typography.footnote,
    color: colors.textSecondary,
    marginTop: 2,
  },
  footerSection: {
    gap: spacing.sm,
  },
  primaryBtn: {
    backgroundColor: colors.accentGold,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accentGold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBtnPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  primaryBtnText: {
    ...typography.headline,
    color: colors.btnPrimaryText,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  secondaryBtn: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  secondaryBtnText: {
    ...typography.subhead,
    color: colors.textSecondary,
  },
  secondaryBtnHighlight: {
    color: colors.accentGold,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  regulatoryText: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 14,
    paddingHorizontal: spacing.sm,
  },
});
