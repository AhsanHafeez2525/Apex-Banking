import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { Bell, Settings } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, radius, spacing, typography } from '@/theme';
import { accountsApi } from '../api/accounts-api';
import { Account, Transaction } from '../types';
import { BalanceHeroCard } from '../components/balance-hero-card';
import { QuickActionsRow } from '../components/quick-actions-row';
import { CardPreviewBanner } from '../components/card-preview-banner';
import { RecentTransactionsList } from '../components/recent-transactions-list';
import { TransactionDetailModal } from '../components/transaction-detail-modal';

export function HomeScreen() {
  const router = useRouter();

  const [account, setAccount] = useState<Account | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);

  const loadData = async () => {
    try {
      const [accRes, txnRes] = await Promise.all([
        accountsApi.getAccounts(),
        accountsApi.getTransactions('acc-0193f-current', { limit: 5 }),
      ]);

      if (accRes?.data && accRes.data.length > 0) {
        setAccount(accRes.data[0]);
      }
      if (txnRes?.data) {
        setTransactions(txnRes.data);
      }
    } catch (err: any) {
      console.warn('⚠️ [Home Load Error]:', err?.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadData();
  };

  const handleQuickAction = (action: string) => {
    Alert.alert(action, `${action} feature is ready in Phase 1 MVP.`);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Subtle Ambient Radial Glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="ambientBlueGlow"
              cx="50%"
              cy="8%"
              rx="60%"
              ry="25%"
              fx="50%"
              fy="8%"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor="#0284C7" stopOpacity="0.16" />
              <Stop offset="60%" stopColor="#0284C7" stopOpacity="0.04" />
              <Stop offset="100%" stopColor="#080D1A" stopOpacity="0.0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#ambientBlueGlow)" />
        </Svg>
      </View>

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor="#38BDF8"
            />
          }
        >
          {/* Header Profile & Actions */}
          <View style={styles.headerRow}>
            {/* Left: Avatar + Greeting */}
            <View style={styles.profileCol}>
              {/* Initials Avatar HT with subtle gradient */}
              <View style={styles.avatarCircle}>
                <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                  <Defs>
                    <LinearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <Stop offset="0%" stopColor="#D97706" />
                      <Stop offset="100%" stopColor="#0284C7" />
                    </LinearGradient>
                  </Defs>
                  <Rect width="100%" height="100%" rx={22} fill="url(#avatarGrad)" />
                </Svg>
                <Text style={styles.avatarInitials}>HT</Text>
              </View>

              <View style={styles.nameBlock}>
                <Text style={styles.greetingText}>Good morning</Text>
                <Text style={styles.userNameText}>Hamza</Text>
              </View>
            </View>

            {/* Right: Bell & Settings */}
            <View style={styles.headerActions}>
              <Pressable
                onPress={() => Alert.alert('Notifications', 'No unread notifications.')}
                style={styles.iconCircleBtn}
                accessibilityRole="button"
                accessibilityLabel="Notifications"
                hitSlop={8}
              >
                <Bell size={19} color="#FFFFFF" strokeWidth={2} />
                <View style={styles.notificationDot} />
              </Pressable>

              <Pressable
                onPress={() => router.push('/(auth)/change-password' as any)}
                style={styles.iconCircleBtn}
                accessibilityRole="button"
                accessibilityLabel="Settings"
                hitSlop={8}
              >
                <Settings size={19} color="#FFFFFF" strokeWidth={2} />
              </Pressable>
            </View>
          </View>

          {/* Balance Hero Card */}
          <BalanceHeroCard
            availableBalance={account?.balances.available.amount || '1849250.00'}
            ledgerBalance={account?.balances.ledger.amount || '1899250.00'}
            maskedIban={account?.maskedIban || 'PK36 SCBL •• 6702'}
          />

          {/* 4 Quick Actions Row */}
          <QuickActionsRow
            onSendMoney={() => handleQuickAction('Send Money')}
            onPayBills={() => handleQuickAction('Pay Bills')}
            onTopUp={() => handleQuickAction('Top-Up')}
            onBeneficiaries={() => handleQuickAction('Beneficiaries')}
          />

          {/* Apex Titanium Debit Card Preview */}
          <CardPreviewBanner
            cardName="Apex Titanium Debit"
            cardNumberMasked="•••• 4829 (Physical Card)"
            status="ACTIVE"
            onPress={() => Alert.alert('Debit Card', 'Apex Titanium Debit Card details.')}
          />

          {/* Recent Transactions Section */}
          <View style={styles.recentSection}>
            <RecentTransactionsList
              transactions={transactions}
              onSelectTransaction={(txn) => setSelectedTxn(txn)}
            />
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Transaction Detail Bottom Sheet Modal */}
      <TransactionDetailModal
        transaction={selectedTxn}
        isOpen={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
      />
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
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 12 : 6,
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 4,
  },
  profileCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarInitials: {
    fontSize: 16,
    fontWeight: '800',
    color: '#080D1A',
    letterSpacing: 0.5,
  },
  nameBlock: {
    justifyContent: 'center',
  },
  greetingText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    marginBottom: 1,
  },
  userNameText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0F1A2E',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
  },
  recentSection: {
    marginTop: 6,
  },
});
