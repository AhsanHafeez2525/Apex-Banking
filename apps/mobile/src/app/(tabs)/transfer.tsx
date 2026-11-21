import React from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Send } from 'lucide-react-native';
import { colors } from '@/theme';

export default function TransferTab() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.iconCircle}>
          <Send size={32} color="#38BDF8" strokeWidth={2.2} />
        </View>
        <Text style={styles.title}>Transfers & Payments</Text>
        <Text style={styles.subtitle}>
          Instant Raast transfers, 1LINK IBFT, and local bank transfers.
        </Text>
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
});
