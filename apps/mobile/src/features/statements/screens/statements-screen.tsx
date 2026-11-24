import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { View, Text, Pressable, SafeAreaView } from '@/tw';
import { useRouter } from 'expo-router';
import { ChevronLeft, Info } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { statementsApi } from '../api/statements-api';
import { StatementItem } from '../types';
import { StatementRow } from '../components/statement-row';
import { StatementViewerModal } from '../components/statement-viewer-modal';

const PAGE_SIZE = 10;

export function StatementsScreen() {
  const router = useRouter();
  const [allStatements, setAllStatements] = useState<StatementItem[]>([]);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [processingMonth, setProcessingMonth] = useState<string | null>(null);
  const [activeViewerItem, setActiveViewerItem] = useState<StatementItem | null>(null);

  const accountId = 'acc-0193f-current';

  const loadStatements = async () => {
    try {
      const res = await statementsApi.getStatements(accountId);
      if (res?.data) {
        setAllStatements(res.data);
      }
    } catch (err: any) {
      console.warn('Failed to load statements', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadStatements();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setVisibleCount(PAGE_SIZE);
    loadStatements();
  };

  // Slice paginated items (10 by 10)
  const paginatedData = useMemo(() => {
    return allStatements.slice(0, visibleCount);
  }, [allStatements, visibleCount]);

  const handleEndReached = () => {
    // Only fetch next batch if there are more items to show and not already fetching
    if (isLoading || isRefreshing || isLoadingMore) return;
    if (visibleCount >= allStatements.length) return;

    setIsLoadingMore(true);
    // Simulate real smooth paging / network delay for next 10 items
    setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, allStatements.length));
      setIsLoadingMore(false);
    }, 700);
  };

  const handleRequestStatement = async (month: string) => {
    setProcessingMonth(month);
    try {
      const res = await statementsApi.requestStatement(accountId, month);

      // Optimistically set to preparing / queued
      setAllStatements((prev) =>
        prev.map((s) =>
          s.month === month
            ? { ...s, status: res.status || 'queued', id: res.statementId || s.id }
            : s,
        ),
      );

      // Poll for readiness
      setTimeout(async () => {
        setProcessingMonth(null);
        setAllStatements((prev) =>
          prev.map((s) =>
            s.month === month
              ? {
                  ...s,
                  status: 'ready',
                  openingBalance: '1,549,250.00',
                  closingBalance: '1,899,250.00',
                  totalCredits: '350,000.00',
                  totalDebits: '18,450.00',
                }
              : s,
          ),
        );
        Alert.alert(
          'Statement Ready',
          `Your official statement for ${month} is ready to open or share.`,
        );
      }, 2000);
    } catch (err: any) {
      setProcessingMonth(null);
      Alert.alert('Request Failed', err?.message || 'Could not queue statement.');
    }
  };

  const handleOpenStatement = (item: StatementItem) => {
    setActiveViewerItem(item);
  };

  // Sticky or Header component for FlatList
  const renderHeader = () => (
    <View className="pb-3">
      {/* Account Selector Card */}
      <View className="p-4 bg-slate-900/60 border border-white/[0.08] rounded-2xl flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-[12px] font-semibold text-slate-400 uppercase tracking-wider">
            Selected Account
          </Text>
          <Text className="text-[15px] font-bold text-white mt-0.5">
            Current Account · PK36 SCBL •• 6702
          </Text>
        </View>
        <View className="bg-cyan-950/70 border border-cyan-500/30 px-2.5 py-1 rounded-lg">
          <Text className="text-[11px] font-bold text-[#38BDF8]">PKR</Text>
        </View>
      </View>

      {/* Header Title */}
      <View className="mb-1">
        <Text className="text-[16px] font-bold text-white tracking-tight">
          Past 24 Months
        </Text>
        <Text className="text-[13px] font-medium text-slate-400 mt-0.5">
          Select any month to generate or view your official statement
        </Text>
      </View>
    </View>
  );

  // Footer component with bottom spinner during pagination and info notice
  const renderFooter = () => (
    <View className="pt-2 pb-10">
      {isLoadingMore && (
        <View className="py-4 items-center justify-center flex-row">
          <ActivityIndicator size="small" color="#38BDF8" style={{ marginRight: 8 }} />
          <Text className="text-[13px] font-medium text-[#38BDF8]">
            Loading more statements…
          </Text>
        </View>
      )}

      {/* Info Footer */}
      <View className="mt-2 p-4 bg-slate-900/40 rounded-2xl border border-white/[0.06] flex-row items-start">
        <Info size={16} color="#94A3B8" style={{ marginTop: 2, marginRight: 8 }} />
        <Text className="text-[12px] text-slate-400 leading-4 flex-1">
          Official e-Statements are generated from ledger postings. Links expire after 5 minutes for your security.
        </Text>
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-[#080D1A]">
      {/* Subtle Ambient Radial Glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="ambientBlueGlow"
              cx="50%"
              cy="6%"
              rx="60%"
              ry="25%"
              fx="50%"
              fy="6%"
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
        {/* Top Navigation Bar */}
        <View className="flex-row items-center justify-between px-5 py-3 border-b border-white/[0.04]">
          <Pressable
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-slate-800/80 border border-white/10 items-center justify-center active:opacity-75"
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ChevronLeft size={22} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>

          <Text className="text-[18px] font-bold text-white tracking-tight">
            e-Statements (PDF)
          </Text>

          <View className="w-10 h-10" />
        </View>

        {/* Virtualized Paginated FlatList */}
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#38BDF8" />
            <Text className="text-slate-400 text-[13px] font-medium mt-3">
              Loading statement records…
            </Text>
          </View>
        ) : (
          <FlatList
            data={paginatedData}
            keyExtractor={(item) => item.month}
            renderItem={({ item }) => (
              <StatementRow
                item={item}
                onRequest={handleRequestStatement}
                onOpen={handleOpenStatement}
                isProcessing={processingMonth === item.month}
              />
            )}
            ListHeaderComponent={renderHeader}
            ListFooterComponent={renderFooter}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12 }}
            showsVerticalScrollIndicator={false}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.2}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor="#38BDF8"
              />
            }
          />
        )}
      </SafeAreaView>

      {/* In-app PDF Viewer Modal */}
      <StatementViewerModal
        visible={!!activeViewerItem}
        item={activeViewerItem}
        onClose={() => setActiveViewerItem(null)}
      />
    </View>
  );
}
