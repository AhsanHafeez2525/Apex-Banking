import React, { useState, useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  SafeAreaView,
  KeyboardAvoidingView,
} from '@/tw';
import {
  Send,
  UserPlus,
  Search,
  X,
  Users,
  Zap,
} from 'lucide-react-native';
import {
  Beneficiary,
  BeneficiaryRow,
  AddBeneficiaryModal,
  BeneficiaryDetailModal,
  beneficiariesApi,
} from '@/features/beneficiaries';
import {
  Transfer,
  RailChooser,
  TransferAmountForm,
  TransferReviewSheet,
  TransferOtpSheet,
  TransferReceiptModal,
} from '@/features/transfers';

const PAGE_SIZE = 10;

export default function TransferTab() {
  const router = useRouter();
  // --- Hub State ---
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRail, setSelectedRail] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [displayedCount, setDisplayedCount] = useState(PAGE_SIZE);
  const [loadingMore, setLoadingMore] = useState(false);

  // --- Modal States ---
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedBeneficiaryForDetail, setSelectedBeneficiaryForDetail] = useState<Beneficiary | null>(null);

  // --- Transfer Flow States ---
  const [activeTransferBeneficiary, setActiveTransferBeneficiary] = useState<Beneficiary | null>(null);
  const [reviewSheetVisible, setReviewSheetVisible] = useState(false);
  const [pendingTransferData, setPendingTransferData] = useState<{
    amount: string;
    fee: string;
    totalDebit: string;
    purposeCode: string;
    purposeLabel: string;
    note?: string;
    fromAccountId: string;
  } | null>(null);

  // Step-Up Challenge & Receipt Modal States
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otpSheetVisible, setOtpSheetVisible] = useState(false);
  const [completedTransfer, setCompletedTransfer] = useState<Transfer | null>(null);
  const [receiptVisible, setReceiptVisible] = useState(false);

  useEffect(() => {
    loadBeneficiaries();
  }, [selectedRail]);

  const loadBeneficiaries = async () => {
    try {
      const list = await beneficiariesApi.getBeneficiaries({
        rail: selectedRail === 'all' ? undefined : selectedRail,
      });
      setBeneficiaries(list);
    } catch (err) {
      console.log('Failed to fetch beneficiaries:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setDisplayedCount(PAGE_SIZE);
    loadBeneficiaries();
  };

  // Client-side filtering by query
  const filteredBeneficiaries = useMemo(() => {
    let result = beneficiaries;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (b) =>
          b.nickname.toLowerCase().includes(q) ||
          b.title.toLowerCase().includes(q) ||
          (b.bankName && b.bankName.toLowerCase().includes(q)) ||
          b.maskedAccount.includes(q),
      );
    }
    return result;
  }, [beneficiaries, searchQuery]);

  // Paginated chunk for FlatList
  const paginatedData = useMemo(() => {
    return filteredBeneficiaries.slice(0, displayedCount);
  }, [filteredBeneficiaries, displayedCount]);

  const handleEndReached = () => {
    if (displayedCount < filteredBeneficiaries.length && !loadingMore) {
      setLoadingMore(true);
      setTimeout(() => {
        setDisplayedCount((prev) => Math.min(prev + PAGE_SIZE, filteredBeneficiaries.length));
        setLoadingMore(false);
      }, 350);
    }
  };

  const handleBeneficiarySelect = (b: Beneficiary) => {
    setActiveTransferBeneficiary(b);
  };

  const handleBeneficiaryManage = (b: Beneficiary) => {
    setSelectedBeneficiaryForDetail(b);
    setDetailModalVisible(true);
  };

  const handleBeneficiarySaved = (newBeneficiary: Beneficiary) => {
    setBeneficiaries((prev) => [newBeneficiary, ...prev]);
    // Immediately prompt to send money to newly added payee
    setActiveTransferBeneficiary(newBeneficiary);
  };

  const handleBeneficiaryUpdated = (updated: Beneficiary) => {
    setBeneficiaries((prev) =>
      prev.map((b) => (b.id === updated.id ? updated : b)),
    );
  };

  const handleBeneficiaryDeleted = (id: string) => {
    setBeneficiaries((prev) => prev.filter((b) => b.id !== id));
  };

  // --- Transfer Flow Transitions ---
  const handleProceedToReview = (data: {
    amount: string;
    fee: string;
    totalDebit: string;
    purposeCode: string;
    purposeLabel: string;
    note?: string;
    fromAccountId: string;
  }) => {
    setPendingTransferData(data);
    setReviewSheetVisible(true);
  };

  const handleTransferSuccess = (transfer: Transfer) => {
    setReviewSheetVisible(false);
    setOtpSheetVisible(false);
    setActiveTransferBeneficiary(null);
    setPendingTransferData(null);
    setChallengeId(null);
    setCompletedTransfer(transfer);
    setReceiptVisible(true);
    // Refresh list to update lastUsedAt
    loadBeneficiaries();
  };

  const handleChallengeRequired = (newChallengeId: string) => {
    setChallengeId(newChallengeId);
    setReviewSheetVisible(false);
    setOtpSheetVisible(true);
  };

  // Render Amount screen if a beneficiary is actively selected for payment
  if (activeTransferBeneficiary) {
    return (
      <SafeAreaView className="flex-1 bg-[#080D1A]">
        <TransferAmountForm
          beneficiary={activeTransferBeneficiary}
          onBack={() => setActiveTransferBeneficiary(null)}
          onProceedToReview={handleProceedToReview}
        />

        {/* Review Bottom Sheet (Screen 10) */}
        {pendingTransferData && (
          <TransferReviewSheet
            visible={reviewSheetVisible}
            beneficiary={activeTransferBeneficiary}
            transferData={pendingTransferData}
            onClose={() => setReviewSheetVisible(false)}
            onSuccess={handleTransferSuccess}
            onChallengeRequired={handleChallengeRequired}
          />
        )}

        {/* OTP Step-up Sheet (Screen 10 Step-up) */}
        {pendingTransferData && (
          <TransferOtpSheet
            visible={otpSheetVisible}
            challengeId={challengeId}
            beneficiary={activeTransferBeneficiary}
            transferData={pendingTransferData}
            onClose={() => setOtpSheetVisible(false)}
            onSuccess={handleTransferSuccess}
          />
        )}

        {/* Digital Receipt Modal (Screen 11) */}
        <TransferReceiptModal
          visible={receiptVisible}
          transfer={completedTransfer}
          onClose={() => setReceiptVisible(false)}
        />
      </SafeAreaView>
    );
  }

  // Render Transfer Hub
  return (
    <SafeAreaView className="flex-1 bg-[#080D1A]">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 px-4 pt-2"
      >
        {/* Header */}
        <View className="flex-row items-center justify-between pb-3 mt-1">
          <View>
            <Text className="text-white font-extrabold text-2xl tracking-tight">
              Transfer & Pay
            </Text>
            <Text className="text-slate-400 text-xs">
              Instant Raast, 1LINK IBFT & Apex transfers
            </Text>
          </View>

          {/* Quick Action: Add Payee */}
          <Pressable
            onPress={() => setAddModalVisible(true)}
            className="flex-row items-center bg-[#0284C7] px-3.5 py-2 rounded-xl active:opacity-85 shadow-md shadow-sky-900/40"
          >
            <UserPlus size={16} color="#FFFFFF" strokeWidth={2.4} />
            <Text className="text-white font-bold text-xs ml-1.5 uppercase tracking-wide">
              Add Payee
            </Text>
          </Pressable>
        </View>

        {/* 1Bill Utilities & Mobile Top-Up Banner */}
        <Pressable
          onPress={() => router.push('/bills')}
          accessibilityRole="button"
          accessibilityLabel="Open 1Bill utility payments and mobile top-up"
          className="flex-row items-center justify-between bg-[#142036]/70 border border-[#38BDF8]/20 rounded-xl px-3.5 py-2.5 mb-3 active:bg-[#1E293B]"
        >
          <View className="flex-row items-center gap-2.5">
            <View className="w-8 h-8 rounded-lg bg-[#38BDF8]/15 items-center justify-center border border-[#38BDF8]/30">
              <Zap size={15} color="#38BDF8" />
            </View>
            <View>
              <Text className="text-xs font-bold text-white">
                Pay Bills & 1Bill Utilities
              </Text>
              <Text className="text-[10px] text-[#94A3B8]">
                Electricity, Gas, Water, Telcos & Mobile Top-Up
              </Text>
            </View>
          </View>
          <View className="bg-[#38BDF8]/15 px-2.5 py-1 rounded-md">
            <Text className="text-[10px] font-bold text-[#38BDF8] uppercase">
              PAY BILLS
            </Text>
          </View>
        </Pressable>

        {/* Rail Chooser */}
        <RailChooser
          selectedRail={selectedRail}
          onSelectRail={(rail) => {
            setSelectedRail(rail);
            setDisplayedCount(PAGE_SIZE);
          }}
        />

        {/* Search Bar */}
        <View className="flex-row items-center bg-[rgba(20,32,54,0.85)] border border-white/10 rounded-xl px-3.5 py-2.5 mb-3">
          <Search size={16} color="#94A3B8" />
          <TextInput
            placeholder="Search payees by nickname, title or bank"
            placeholderTextColor="#64748B"
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="flex-1 text-white text-xs ml-2 font-medium"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <X size={15} color="#94A3B8" />
            </Pressable>
          )}
        </View>

        {/* Beneficiaries Virtualized List */}
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#38BDF8" size="large" />
            <Text className="text-slate-400 text-xs mt-3">Loading verified payees...</Text>
          </View>
        ) : (
          <FlatList
            data={paginatedData}
            keyExtractor={(item) => item.id}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.5}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#38BDF8"
              />
            }
            renderItem={({ item }) => (
              <BeneficiaryRow
                beneficiary={item}
                onPress={() => handleBeneficiarySelect(item)}
                onLongPress={() => handleBeneficiaryManage(item)}
              />
            )}
            ListFooterComponent={
              loadingMore ? (
                <View className="py-4 items-center justify-center">
                  <ActivityIndicator color="#38BDF8" size="small" />
                  <Text className="text-slate-500 text-[11px] mt-1">Loading more payees...</Text>
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <View className="items-center justify-center py-16 px-6">
                <View className="w-16 h-16 rounded-full bg-white/5 items-center justify-center mb-3 border border-white/10">
                  <Users size={28} color="#64748B" />
                </View>
                <Text className="text-white font-bold text-base text-center">
                  {searchQuery ? 'No matching payees found' : 'No payees saved yet'}
                </Text>
                <Text className="text-slate-400 text-xs text-center mt-1.5 leading-5 max-w-[280px]">
                  {searchQuery
                    ? `No payees matched "${searchQuery}". Check the nickname or clear the search filter.`
                    : 'Add someone you pay regularly to enjoy 1-tap instant transfers.'}
                </Text>
                <Pressable
                  onPress={() => setAddModalVisible(true)}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-[#0284C7] active:opacity-85"
                >
                  <Text className="text-white font-bold text-xs uppercase tracking-wider">
                    Add First Payee
                  </Text>
                </Pressable>
              </View>
            }
          />
        )}
      </KeyboardAvoidingView>

      {/* Add Beneficiary Modal Flow */}
      <AddBeneficiaryModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onSaved={handleBeneficiarySaved}
      />

      {/* Beneficiary Detail & Manage Modal */}
      <BeneficiaryDetailModal
        visible={detailModalVisible}
        beneficiary={selectedBeneficiaryForDetail}
        onClose={() => setDetailModalVisible(false)}
        onSendMoney={(b) => {
          setDetailModalVisible(false);
          setActiveTransferBeneficiary(b);
        }}
        onUpdated={handleBeneficiaryUpdated}
        onDeleted={handleBeneficiaryDeleted}
      />

      {/* Standalone Digital Receipt Modal */}
      <TransferReceiptModal
        visible={receiptVisible}
        transfer={completedTransfer}
        onClose={() => setReceiptVisible(false)}
      />
    </SafeAreaView>
  );
}
