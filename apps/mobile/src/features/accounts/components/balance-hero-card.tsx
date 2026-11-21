import React, { useState } from 'react';
import {
  Alert,
  Clipboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AlertTriangle, Copy, Eye, EyeOff } from 'lucide-react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { colors, radius, spacing, typography } from '@/theme';

interface BalanceHeroCardProps {
  availableBalance?: string;
  ledgerBalance?: string;
  maskedIban?: string;
  fullIban?: string;
  onCopyIban?: () => void;
}

export function BalanceHeroCard({
  availableBalance = '1849250.00',
  ledgerBalance = '1899250.00',
  maskedIban = 'PK36 SCBL •• 6702',
  fullIban = 'PK36SCBL0000001123456702',
  onCopyIban,
}: BalanceHeroCardProps) {
  const [isVisible, setIsVisible] = useState(true);

  const formatAmount = (val: string) => {
    const num = parseFloat(val);
    if (isNaN(num)) return val;
    return num.toLocaleString('en-PK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formattedAvailable = formatAmount(availableBalance);
  const formattedLedger = formatAmount(ledgerBalance);

  // Split into whole and decimal parts for styling ".00"
  const [wholePart, decimalPart] = formattedAvailable.split('.');

  const handleCopy = () => {
    Clipboard.setString(fullIban);
    if (onCopyIban) {
      onCopyIban();
    } else {
      Alert.alert('IBAN Copied', `${fullIban} copied to clipboard.`);
    }
  };

  return (
    <View style={styles.cardContainer}>
      {/* Background SVG Grid Pattern & Gradient */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="heroCardBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#0F1F38" stopOpacity="0.85" />
              <Stop offset="50%" stopColor="#0A162B" stopOpacity="0.90" />
              <Stop offset="100%" stopColor="#08101E" stopOpacity="0.95" />
            </LinearGradient>
            <Pattern id="dotGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <Circle cx="10" cy="10" r="1.2" fill="#38BDF8" fillOpacity="0.10" />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" rx={20} fill="url(#heroCardBg)" />
          <Rect width="100%" height="100%" rx={20} fill="url(#dotGrid)" />
        </Svg>
      </View>

      {/* Top Header Row: Label & Eye Toggle */}
      <View style={styles.headerRow}>
        <Text style={styles.label}>AVAILABLE BALANCE</Text>
        <Pressable
          onPress={() => setIsVisible((v) => !v)}
          style={({ pressed }) => [styles.eyeButton, pressed && { opacity: 0.7 }]}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={isVisible ? 'Hide balance' : 'Show balance'}
        >
          {isVisible ? (
            <Eye size={18} color="#94A3B8" />
          ) : (
            <EyeOff size={18} color="#94A3B8" />
          )}
        </Pressable>
      </View>

      {/* Main Available Balance */}
      <View style={styles.amountRow}>
        {isVisible ? (
          <View style={styles.amountDisplay}>
            <Text style={styles.currencyPrefix}>Rs </Text>
            <Text style={styles.wholeAmount}>{wholePart}</Text>
            <Text style={styles.decimalAmount}>.{decimalPart || '00'}</Text>
          </View>
        ) : (
          <Text style={styles.hiddenAmount}>Rs ••••••••••</Text>
        )}
      </View>

      {/* Sub-Balance (Ledger) & Masked IBAN */}
      <View style={styles.subRow}>
        <Text style={styles.subText}>
          Ledger: {isVisible ? `Rs ${formattedLedger}` : 'Rs ••••••'} ·{' '}
          <Text style={styles.ibanText} onPress={handleCopy}>
            {maskedIban}
          </Text>
        </Text>

        {/* Small Amber Warning Icon on Right */}
        <View style={styles.alertIconBadge}>
          <AlertTriangle size={12} color="#F59E0B" fill="#F59E0B" />
        </View>
      </View>

      {/* Glowing Ambient Cyan Wave Line across bottom */}
      <View style={styles.waveContainer} pointerEvents="none">
        <Svg width="100%" height={24} viewBox="0 0 300 24" fill="none">
          <Path
            d="M 5 16 C 50 6, 80 20, 140 10 C 190 2, 230 18, 295 12"
            stroke="#0284C7"
            strokeWidth={2.6}
            strokeLinecap="round"
          />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 22,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.20)',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#0A1526',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  eyeButton: {
    padding: 4,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginVertical: 4,
  },
  amountDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  currencyPrefix: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  wholeAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.8,
  },
  decimalAmount: {
    fontSize: 22,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.85)',
    letterSpacing: -0.5,
  },
  hiddenAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingRight: 4,
  },
  subText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#94A3B8',
  },
  ibanText: {
    color: '#38BDF8',
    fontWeight: '600',
  },
  alertIconBadge: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveContainer: {
    marginTop: 8,
    width: '100%',
    height: 24,
  },
});
