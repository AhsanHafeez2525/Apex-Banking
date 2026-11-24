import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { View, Text, Pressable, ScrollView, SafeAreaView } from '@/tw';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { Bell, FileText, Settings } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { accountsApi } from '../api/accounts-api';
import { Account, Transaction } from '../types';
import { BalanceHeroCard } from '../components/balance-hero-card';
import { QuickActionsRow } from '../components/quick-actions-row';
import { CardPreviewBanner } from '../components/card-preview-banner';
import { RecentTransactionsList } from '../components/recent-transactions-list';
import { TransactionDetailModal } from '../components/transaction-detail-modal';
import { notificationsApi } from '@/features/notifications';

export function HomeScreen() {
  const router = useRouter();

  const [account, setAccount] = useState<Account | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);

  const loadData = async () => {
    try {
      const [accRes, txnRes, unreadCount] = await Promise.all([
        accountsApi.getAccounts(),
        accountsApi.getTransactions('acc-0193f-current', { limit: 5 }),
        notificationsApi.getUnreadCount(),
      ]);

      if (accRes?.data && accRes.data.length > 0) {
        setAccount(accRes.data[0]);
      }
      if (txnRes?.data) {
        setTransactions(txnRes.data);
      }
      setUnreadNotifs(unreadCount);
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
    <View className="flex-1 bg-[#080D1A]">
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

      <SafeAreaView className="flex-1">
        <ScrollView
          contentContainerClassName="px-4 pt-2 pb-8"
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
          <View className="flex-row justify-between items-center mb-5 mt-1">
            {/* Left: Avatar + Greeting */}
            <View className="flex-row items-center gap-3">
              {/* Initials Avatar HT with subtle gradient */}
              <View className="w-11 h-11 rounded-full items-center justify-center overflow-hidden relative">
                <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                  <Defs>
                    <LinearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <Stop offset="0%" stopColor="#D97706" />
                      <Stop offset="100%" stopColor="#0284C7" />
                    </LinearGradient>
                  </Defs>
                  <Rect width="100%" height="100%" rx={22} fill="url(#avatarGrad)" />
                </Svg>
                <Text className="text-[16px] font-black text-[#0B0F19] tracking-wider z-10">HT</Text>
              </View>

              <View className="justify-center">
                <Text className="text-[12.5px] font-medium text-slate-400 leading-4 mb-0.5">Good morning</Text>
                <Text className="text-[19px] font-extrabold text-white tracking-tight leading-6">Hamza</Text>
              </View>
            </View>

            {/* Right: Bell & Settings */}
            <View className="flex-row items-center gap-2.5">
              <Pressable
                onPress={() => router.push('/notifications')}
                className="w-10 h-10 rounded-full bg-[#0F1A2E] border border-white/[0.08] items-center justify-center relative active:opacity-75"
                accessibilityRole="button"
                accessibilityLabel="Notifications"
                hitSlop={8}
              >
                <Bell size={19} color="#FFFFFF" strokeWidth={2} />
                {unreadNotifs > 0 && (
                  <View className="absolute top-[8px] right-[7px] min-w-[15px] h-[15px] px-1 rounded-full bg-[#EF4444] items-center justify-center border border-[#080D1A]">
                    <Text className="text-[9px] font-black text-white">
                      {unreadNotifs > 9 ? '9+' : unreadNotifs}
                    </Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                onPress={() => router.push('/(auth)/change-password' as any)}
                className="w-10 h-10 rounded-full bg-[#0F1A2E] border border-white/[0.08] items-center justify-center active:opacity-75"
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
            onSendMoney={() => router.push('/(tabs)/transfer')}
            onPayBills={() => router.push('/bills')}
            onTopUp={() => router.push('/topup')}
            onBeneficiaries={() => router.push('/(tabs)/transfer')}
          />

          {/* Apex Titanium Debit Card Preview */}
          <CardPreviewBanner
            cardName="Apex Titanium Debit"
            cardNumberMasked="•••• 4829 (Physical Card)"
            status="ACTIVE"
            onPress={() => Alert.alert('Debit Card', 'Apex Titanium Debit Card details.')}
          />

          {/* Recent Transactions Section */}
          <View className="mt-1.5">
            <RecentTransactionsList
              transactions={transactions}
              onSelectTransaction={(txn) => setSelectedTxn(txn)}
            />

            {/* Design Spec Button: Download e-statement (PDF) */}
            <Pressable
              onPress={() => router.push('/statements')}
              className="mt-3 py-3.5 px-4 rounded-2xl bg-slate-900/60 border border-white/[0.08] flex-row items-center justify-center active:opacity-75"
              accessibilityRole="button"
              accessibilityLabel="Download e-statement PDF"
            >
              <FileText size={17} color="#38BDF8" strokeWidth={2.2} />
              <Text className="text-[14px] font-bold text-[#38BDF8] ml-2">
                Download e-statement (PDF)
              </Text>
            </Pressable>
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
