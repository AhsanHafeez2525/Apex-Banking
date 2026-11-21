import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';

interface CardPreviewBannerProps {
  cardName?: string;
  cardNumberMasked?: string;
  status?: string;
  onPress?: () => void;
}

export function CardPreviewBanner({
  cardName = 'Apex Titanium Debit',
  cardNumberMasked = '•••• 4829 (Physical Card)',
  status = 'ACTIVE',
  onPress,
}: CardPreviewBannerProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.bannerContainer,
        pressed && styles.bannerPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${cardName}, ${cardNumberMasked}, ${status}`}
    >
      {/* Left side info */}
      <View style={styles.leftCol}>
        <View style={styles.titleRow}>
          <Text style={styles.cardName}>{cardName}</Text>
          <View style={styles.linkBadge}>
            <Text style={styles.linkBadgeText}>1LINK</Text>
          </View>
        </View>
        <Text style={styles.cardNumber}>{cardNumberMasked}</Text>
      </View>

      {/* Right side active pill */}
      <View style={styles.activePill}>
        <Text style={styles.activePillText}>{status}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    backgroundColor: '#0C1425',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  bannerPressed: {
    opacity: 0.85,
    backgroundColor: '#0F1A30',
  },
  leftCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  linkBadge: {
    backgroundColor: 'rgba(2, 132, 199, 0.20)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(56, 189, 248, 0.40)',
  },
  linkBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#38BDF8',
    letterSpacing: 0.5,
  },
  cardNumber: {
    fontSize: 13,
    fontWeight: '500',
    color: '#94A3B8',
  },
  activePill: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  activePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
    letterSpacing: 0.6,
  },
});
