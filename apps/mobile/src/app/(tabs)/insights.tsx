import React, { useState, useEffect, useCallback } from 'react';
import {
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable } from '@/tw';
import {
  Calendar,
  ChevronDown,
  TrendingDown,
  Sparkles,
  AlertCircle,
  PiggyBank,
  Check,
} from 'lucide-react-native';
import {
  insightsApi,
  MonthlyInsightsSummary,
  InsightCategoryMeta,
  CategoryItem,
  SpendDonut,
  SpendSegmentBar,
  CategoryBreakdownRow,
  RecategoriseModal,
} from '@/features/insights';

export default function InsightsTab() {
  const insets = useSafeAreaInsets();

  const [availableMonths, setAvailableMonths] = useState<string[]>(['2026-11', '2026-10', '2026-09']);
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [isMonthPickerVisible, setIsMonthPickerVisible] = useState(false);

  const [summary, setSummary] = useState<MonthlyInsightsSummary | null>(null);
  const [categoriesMeta, setCategoriesMeta] = useState<InsightCategoryMeta[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Re-categorise state
  const [reclassifyCategory, setReclassifyCategory] = useState<CategoryItem | null>(null);
  const [isReclassifyLoading, setIsReclassifyLoading] = useState(false);

  const loadInsights = useCallback(async (month: string) => {
    try {
      setErrorMessage('');
      const [monthsData, summaryData, metaData] = await Promise.all([
        insightsApi.getAvailableMonths(),
        insightsApi.getMonthlySummary(month),
        insightsApi.getCategories(),
      ]);

      if (monthsData.length > 0) setAvailableMonths(monthsData);
      setSummary(summaryData);
      setCategoriesMeta(metaData);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load spending insights.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadInsights(selectedMonth);
  }, [selectedMonth, loadInsights]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadInsights(selectedMonth);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const handleSaveRecategorise = async (newKey: string, applyToMerchant: boolean) => {
    if (!reclassifyCategory) return;
    setIsReclassifyLoading(true);
    try {
      // Simulate recategorising a sample transaction
      await insightsApi.recategoriseTransaction('txn-0193-alfatah', newKey, applyToMerchant);
      setReclassifyCategory(null);
      showToast(`Category updated to ${newKey.toUpperCase()}. Rules updated.`);
      loadInsights(selectedMonth);
    } catch (err: any) {
      Alert.alert('Re-categorise Error', err.message || 'Failed to update transaction category.');
    } finally {
      setIsReclassifyLoading(false);
    }
  };

  const formatMonthLabel = (m: string) => {
    const [year, month] = m.split('-');
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const monthName = months[parseInt(month, 10) - 1] || m;
    return `${monthName} ${year}`;
  };

  const totalSpentVal = parseFloat(summary?.totalSpent.amount || '0');
  const formattedTotalSpent = totalSpentVal.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const [spentWhole, spentDec] = formattedTotalSpent.split('.');

  const inflowVal = parseFloat(summary?.totalIn.amount || '0');
  const formattedInflow = inflowVal.toLocaleString('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  const netSavedVal = parseFloat(summary?.net.amount || '0');
  const formattedNetSaved = netSavedVal.toLocaleString('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  // Calculate savings percentage
  const savingsPct = inflowVal > 0 ? Math.round((netSavedVal / inflowVal) * 100) : 0;

  return (
    <View className="flex-1 bg-[#080D1A]">
      {/* Top Header Row (Matching Screen 39) */}
      <View
        style={{ paddingTop: Math.max(insets.top + 8, 48) }}
        className="px-4 pb-3 flex-row items-center justify-between bg-[#080D1A]"
      >
        <View className="flex-row items-center gap-2">
          <Text className="text-2xl font-black text-white">
            Insights
          </Text>
          <View className="bg-[#38BDF8]/15 border border-[#38BDF8]/30 px-2 py-0.5 rounded-full">
            <Text className="text-[10px] font-extrabold text-[#38BDF8] uppercase tracking-wider">
              {selectedMonth.replace('-', ' · ')}
            </Text>
          </View>
        </View>

        {/* Month Switcher Pill Button */}
        <Pressable
          onPress={() => setIsMonthPickerVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Select month for insights"
          className="flex-row items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1.5 rounded-full active:bg-white/20"
        >
          <Calendar size={13} color="#CBD5E1" />
          <Text className="text-xs font-bold text-[#CBD5E1]">
            {formatMonthLabel(selectedMonth).split(' ')[0]}
          </Text>
          <ChevronDown size={13} color="#94A3B8" />
        </Pressable>
      </View>

      {/* Main Content with Virtualized FlatList */}
      <FlatList
        data={summary?.categories || []}
        keyExtractor={(item) => item.key}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#F59E0B"
            colors={['#F59E0B']}
          />
        }
        ListHeaderComponent={
          <>
            {/* Toast Feedback */}
            {toastMessage ? (
              <View className="mb-3 p-3 bg-[#10B981]/15 border border-[#10B981]/30 rounded-xl flex-row items-center gap-2">
                <Sparkles size={15} color="#10B981" />
                <Text className="text-xs text-[#10B981] font-bold flex-1">
                  {toastMessage}
                </Text>
              </View>
            ) : null}

            {/* Error Message */}
            {errorMessage ? (
              <View className="mb-3 p-3 bg-[#EF4444]/15 border border-[#EF4444]/30 rounded-xl flex-row items-center gap-2">
                <AlertCircle size={15} color="#EF4444" />
                <Text className="text-xs text-[#EF4444] font-medium flex-1">
                  {errorMessage}
                </Text>
              </View>
            ) : null}

            {isLoading ? (
              <View className="py-20 items-center justify-center">
                <ActivityIndicator size="large" color="#F59E0B" />
                <Text className="text-xs text-[#94A3B8] mt-3 font-medium">
                  Loading monthly spending analytics...
                </Text>
              </View>
            ) : summary ? (
              <>
                {/* Total Spend Hero Card with Dot Matrix Effect (Screen 39) */}
                <View className="bg-[#142036]/90 border border-white/10 rounded-2xl p-4 mb-4 shadow-xl">
                  {/* Card Header: Total Spent & MoM Badge */}
                  <View className="flex-row items-center justify-between mb-1.5">
                    <Text className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
                      TOTAL SPENT THIS MONTH
                    </Text>
                    {summary.changePct && (
                      <View className="flex-row items-center gap-1 bg-[#10B981]/15 border border-[#10B981]/30 px-2 py-0.5 rounded-full">
                        <TrendingDown size={11} color="#10B981" />
                        <Text className="text-[10px] font-bold text-[#10B981]">
                          {summary.changePct}% vs previous
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Big Tabular Money Total per Screen 39 */}
                  <Text
                    className="text-[32px] font-extrabold text-white tracking-tight my-1"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    <Text className="text-[20px] font-bold text-[#94A3B8]">Rs </Text>
                    {spentWhole}
                    <Text className="text-[20px] font-bold text-[#94A3B8]">.{spentDec || '00'}</Text>
                  </Text>

                  {/* Inflow & Net Saved Row */}
                  <View className="flex-row items-center justify-between pt-3 mt-2 border-t border-white/10">
                    <Text className="text-xs text-[#94A3B8]">
                      Inflow:{' '}
                      <Text
                        className="font-bold text-[#10B981]"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        +Rs {formattedInflow}
                      </Text>
                    </Text>
                    <Text className="text-xs text-[#94A3B8]">
                      Net Saved:{' '}
                      <Text
                        className="font-bold text-[#38BDF8]"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        Rs {formattedNetSaved} ({savingsPct}%)
                      </Text>
                    </Text>
                  </View>
                </View>

                {/* Donut Chart & Category Segment Bar Card */}
                <View className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-4 shadow-lg">
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-xs font-bold text-white uppercase tracking-wider">
                      Spending Breakdown
                    </Text>
                    <Text className="text-[11px] font-bold text-[#F59E0B]">
                      {summary.categories.length} Categories
                    </Text>
                  </View>

                  {/* Accessible SVG Donut */}
                  <SpendDonut
                    categories={summary.categories}
                    totalAmount={summary.totalSpent.amount}
                    currency="Rs"
                  />

                  {/* Horizontal Segment Bar per Screen 39 */}
                  <SpendSegmentBar categories={summary.categories} />
                </View>

                {/* Monthly Savings Pace Banner */}
                <View className="bg-[#142036]/60 border border-white/10 rounded-xl p-3.5 mb-4 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2.5">
                    <View className="w-8 h-8 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 items-center justify-center">
                      <PiggyBank size={16} color="#10B981" />
                    </View>
                    <View>
                      <Text className="text-[10px] text-[#94A3B8] uppercase font-bold">
                        MONTHLY SAVINGS PACE
                      </Text>
                      <Text
                        className="text-xs font-bold text-[#10B981]"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        +Rs 35,200 vs Last Month
                      </Text>
                    </View>
                  </View>
                  <View className="bg-[#10B981]/15 px-2.5 py-1 rounded-full border border-[#10B981]/30">
                    <Text className="text-[9px] font-black text-[#10B981] uppercase tracking-wider">
                      EXCELLENT
                    </Text>
                  </View>
                </View>

                {/* List Header Label */}
                <View className="flex-row items-center justify-between mb-2 px-1">
                  <Text className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">
                    CATEGORY BREAKDOWN
                  </Text>
                  <Text className="text-[10px] text-[#64748B]">
                    Tap Change to reclassify
                  </Text>
                </View>
              </>
            ) : null}
          </>
        }
        renderItem={({ item }) => (
          <CategoryBreakdownRow
            category={item}
            onPressReclassify={() => setReclassifyCategory(item)}
          />
        )}
        ListFooterComponent={
          summary ? (
            <View className="pt-4 pb-8 items-center justify-center">
              <Text className="text-[10px] text-[#64748B]">
                Auto-categorised via MCC & merchant rules (INS-1) · Excludes transfers between own accounts
              </Text>
            </View>
          ) : undefined
        }
      />

      {/* Month Picker Sheet Modal */}
      <Modal
        visible={isMonthPickerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsMonthPickerVisible(false)}
      >
        <View className="flex-1 bg-black/75 items-center justify-center p-6">
          <View className="w-full max-w-sm bg-[#0D1526] border border-white/15 rounded-3xl p-5 shadow-2xl">
            <Text className="text-base font-bold text-white mb-1">
              Select Month
            </Text>
            <Text className="text-xs text-[#94A3B8] mb-4">
              View spending insights for past 24 billing cycles
            </Text>

            <View className="gap-2 mb-4">
              {availableMonths.map((m) => {
                const isSelected = selectedMonth === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => {
                      setSelectedMonth(m);
                      setIsMonthPickerVisible(false);
                    }}
                    className={`flex-row items-center justify-between p-3.5 rounded-xl border ${
                      isSelected
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8]'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        isSelected ? 'text-white' : 'text-[#94A3B8]'
                      }`}
                    >
                      {formatMonthLabel(m)}
                    </Text>
                    {isSelected && (
                      <View className="w-5 h-5 rounded-full bg-[#38BDF8] items-center justify-center">
                        <Check size={12} color="#090E17" strokeWidth={3} />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => setIsMonthPickerVisible(false)}
              className="py-3 items-center justify-center rounded-xl bg-white/5 border border-white/10"
            >
              <Text className="text-xs font-bold text-[#94A3B8]">
                CANCEL
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Reclassify Modal */}
      {reclassifyCategory && (
        <RecategoriseModal
          visible={!!reclassifyCategory}
          categories={categoriesMeta}
          currentCategoryKey={reclassifyCategory.key}
          merchantName={reclassifyCategory.label}
          loading={isReclassifyLoading}
          onClose={() => setReclassifyCategory(null)}
          onSave={handleSaveRecategorise}
        />
      )}
    </View>
  );
}
