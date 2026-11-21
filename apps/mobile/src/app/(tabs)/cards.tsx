import React from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { CreditCard } from 'lucide-react-native';

export default function CardsTab() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.iconCircle}>
          <CreditCard size={32} color="#F59E0B" strokeWidth={2.2} />
        </View>
        <Text style={styles.title}>Debit & Virtual Cards</Text>
        <Text style={styles.subtitle}>
          Manage your Apex Titanium Debit card, freeze/unfreeze, and set online spending limits.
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
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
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
