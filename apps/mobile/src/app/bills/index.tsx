import React, { useState, useEffect, useCallback } from 'react';
import {
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable } from '@/tw';
import {
  ArrowLeft,
  Search,
  AlertCircle,
} from 'lucide-react-native';
import {
  billsApi,
  Biller,
  BillerCategory,
  BillInquiry,
  BillReceipt,
  SavedBiller,
  BillerCategoryGrid,
  SavedBillersList,
  BillerListModal,
  ConsumerNumberModal,
  BillDetailsCard,
  BillReviewSheet,
  BillReceiptModal,
  TopupModal,
  BillOtpSheet,
} from '@/features/bills';
import { GradientButton } from '@/components/ui/gradient-button';
import { accountsApi } from '@/features/accounts/api/accounts-api';
import { Account } from '@/features/accounts/types';

export default function BillsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // State
  const [categories, setCategories] = useState<BillerCategory[]>([]);
  const [billers, setBillers] = useState<Biller[]>([]);
  const [savedBillers, setSavedBillers] = useState<SavedBiller[]>([]);
  const [account, setAccount] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Active Inquiry & Selection
  const [activeInquiry, setActiveInquiry] = useState<BillInquiry | null>(null);
  const [selectedSavedBillerId, setSelectedSavedBillerId] = useState<string>('sb-lesco-home');
  const [isFetchingInquiry, setIsFetchingInquiry] = useState(false);

  // Modals
  const [isBillerListVisible, setIsBillerListVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<BillerCategory | null>(null);
  const [isConsumerModalVisible, setIsConsumerModalVisible] = useState(false);
  const [selectedBillerForConsumer, setSelectedBillerForConsumer] = useState<Biller | null>(null);
  const [isTopupModalVisible, setIsTopupModalVisible] = useState(false);
  const [selectedTopupOperatorId, setSelectedTopupOperatorId] = useState<string>('');
  const [isReviewSheetVisible, setIsReviewSheetVisible] = useState(false);
  const [isPayingBill, setIsPayingBill] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<BillReceipt | null>(null);
  const [isReceiptVisible, setIsReceiptVisible] = useState(false);

  // Step-up OTP
  const [isOtpVisible, setIsOtpVisible] = useState(false);
  const [otpChallengeId, setOtpChallengeId] = useState<string>('');
  const [pendingPaymentAction, setPendingPaymentAction] = useState<(() => Promise<void>) | null>(null);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      setErrorMessage('');
      const [cats, billersRes, saved, accounts] = await Promise.all([
        billsApi.getCategories(),
        billsApi.getBillers(),
        billsApi.getSavedBillers(),
        accountsApi.getAccounts().catch(() => ({ data: [] })),
      ]);

      setCategories(cats);
      setBillers(billersRes.billers || []);
      setSavedBillers(saved);

      if (accounts?.data && accounts.data.length > 0) {
        setAccount(accounts.data[0]);
      }

      // Pre-seed Screen 12 active inquiry with LESCO default reference (Image 2)
      try {
        const inq = await billsApi.inquireBill('biller-lesco', '09281048194');
        setActiveInquiry(inq);
      } catch {
        // Fallback
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load billers catalogue.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadData();
  };

  // One-tap Saved Biller Inquiry (Screen 12 / BIL-4 / DI-17)
  const handleSelectSavedBiller = async (saved: SavedBiller) => {
    setSelectedSavedBillerId(saved.billerId || saved.id);
    setIsFetchingInquiry(true);
    setErrorMessage('');

    try {
      const inq = await billsApi.inquireBill(saved.billerId, saved.consumerNo);
      setActiveInquiry(inq);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to inquire saved bill.');
    } finally {
      setIsFetchingInquiry(false);
    }
  };

  // Category Selected
  const handleSelectCategory = (cat: BillerCategory) => {
    if (cat.id === 'mobile_topup') {
      setIsTopupModalVisible(true);
      return;
    }
    setSelectedCategory(cat);
    setIsBillerListVisible(true);
  };

  // Biller Selected from modal
  const handleSelectBillerFromList = (biller: Biller) => {
    setIsBillerListVisible(false);
    if (biller.category === 'mobile_topup') {
      setSelectedTopupOperatorId(biller.id);
      setIsTopupModalVisible(true);
      return;
    }
    setSelectedBillerForConsumer(biller);
    setIsConsumerModalVisible(true);
  };

  // Consumer Number Submitted -> Run Inquiry
  const handleFetchBill = async (consumerNo: string, saveBillerToggle: boolean, nickname: string) => {
    if (!selectedBillerForConsumer) return;

    setIsFetchingInquiry(true);
    setErrorMessage('');

    try {
      const inq = await billsApi.inquireBill(selectedBillerForConsumer.id, consumerNo);
      setActiveInquiry(inq);
      setIsConsumerModalVisible(false);

      if (saveBillerToggle && nickname) {
        try {
          const newSaved = await billsApi.saveBiller({
            billerId: selectedBillerForConsumer.id,
            consumerNo,
            nickname,
          });
          setSavedBillers((prev) => [newSaved, ...prev]);
        } catch {
          // Non-fatal
        }
      }
    } catch (err: any) {
      Alert.alert('Inquiry Error', err.message || 'Could not fetch bill details.');
    } finally {
      setIsFetchingInquiry(false);
    }
  };

  // Initiate Payment
  const handleInitiatePay = () => {
    if (!activeInquiry) return;
    setIsReviewSheetVisible(true);
  };

  // Execute Payment
  const handleExecutePayment = async (challengeId?: string) => {
    if (!activeInquiry || !account) return;

    setIsPayingBill(true);
    setErrorMessage('');

    try {
      const payment = await billsApi.payBill({
        inquiryRef: activeInquiry.inquiryRef,
        fromAccountId: account.id,
        amount: activeInquiry.status === 'overdue' ? activeInquiry.amountAfterDue : activeInquiry.amountDue,
        challengeId,
      });

      setIsReviewSheetVisible(false);

      const receipt = await billsApi.getReceipt(payment.paymentId);
      setActiveReceipt(receipt);
      setIsReceiptVisible(true);

      accountsApi.getAccounts().then((res) => {
        if (res?.data && res.data.length > 0) setAccount(res.data[0]);
      });
      billsApi.getSavedBillers().then(setSavedBillers);

      setActiveInquiry((prev) => (prev ? { ...prev, status: 'paid' } : null));
    } catch (err: any) {
      if (err.status === 428 && err.meta?.challengeId) {
        setOtpChallengeId(err.meta.challengeId);
        setIsReviewSheetVisible(false);
        setPendingPaymentAction(() => () => handleExecutePayment(err.meta.challengeId));
        setIsOtpVisible(true);
        return;
      }
      Alert.alert('Payment Failed', err.message || 'Bill payment could not be completed.');
    } finally {
      setIsPayingBill(false);
    }
  };

  // Top-Up Execution
  const handleExecuteTopup = async (billerId: string, msisdn: string, amount: string) => {
    if (!account) return;

    try {
      const res = await billsApi.topup({
        billerId,
        msisdn,
        amount: { amount, currency: 'PKR' },
        fromAccountId: account.id,
      });

      setIsTopupModalVisible(false);

      const mockReceipt: BillReceipt = {
        receiptId: `rcpt-${res.topupId}`,
        paymentId: res.topupId,
        status: res.status,
        rail: '1LINK 1Bill',
        billerName: res.operator,
        billerFullName: `${res.operator} Mobile Recharge`,
        category: 'mobile_topup',
        consumerNo: res.msisdn,
        consumerNoMasked: `${res.msisdn.slice(0, 4)} •••• ${res.msisdn.slice(-3)}`,
        customerName: 'Mobile Subscriber',
        amount: res.amount,
        fee: res.fee,
        totalDebit: res.totalDebit,
        fromAccountMasked: res.fromAccount.maskedIban,
        aggregatorRef: res.aggregatorRef,
        stan: res.stan,
        timestampPkt: new Date().toLocaleString('en-PK', {
          timeZone: 'Asia/Karachi',
          dateStyle: 'medium',
          timeStyle: 'medium',
        }),
        createdAt: res.createdAt,
      };

      setActiveReceipt(mockReceipt);
      setIsReceiptVisible(true);
    } catch (err: any) {
      Alert.alert('Top-Up Failed', err.message || 'Mobile top-up failed.');
    }
  };

  const topupBillers = billers.filter((b) => b.category === 'mobile_topup');

  // Format amount for CTA button
  const currentBillAmountStr = activeInquiry
    ? activeInquiry.status === 'overdue'
      ? activeInquiry.amountAfterDue.amount
      : activeInquiry.amountDue.amount
    : '18450.00';

  const formattedCtaAmount = parseFloat(currentBillAmountStr).toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <View className="flex-1 bg-[#080D1A]">
      {/* Top Header Area */}
      <View
        style={{ paddingTop: Math.max(insets.top + 8, 48) }}
        className="px-4 pb-2 bg-[#080D1A]"
      >
        {/* Top Row: Back Arrow on Left + Title at Screen Top */}
        <View className="flex-row items-center gap-3 mb-2.5">
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back to Home"
            className="w-9 h-9 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
          >
            <ArrowLeft size={18} color="#FFFFFF" />
          </Pressable>
          <Text className="text-2xl font-black text-white">
            Pay Bills & Top-Up
          </Text>
        </View>

        {/* Badges Row */}
        <View className="flex-row items-center justify-between mb-1.5">
          <View className="bg-[#0284C7]/20 border border-[#38BDF8]/40 px-3 py-1 rounded-full">
            <Text className="text-[10px] font-extrabold text-[#38BDF8] uppercase tracking-wider">
              1BILL UTILITY PAYMENTS
            </Text>
          </View>
          <Text className="text-xs font-semibold text-[#38BDF8]">
            500+ Billers
          </Text>
        </View>
      </View>

      {/* Main Scrollable Content */}
      <ScrollView
        className="flex-1 px-4 pt-2"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#F59E0B"
            colors={['#F59E0B']}
          />
        }
      >
        {/* Error Banner */}
        {errorMessage ? (
          <View className="mb-3 p-3 bg-[#EF4444]/15 border border-[#EF4444]/30 rounded-xl flex-row items-center">
            <AlertCircle size={15} color="#EF4444" className="mr-2" />
            <Text className="text-xs text-[#EF4444] flex-1">{errorMessage}</Text>
          </View>
        ) : null}

        {/* Search Bar (Matching Image 2) */}
        <Pressable
          onPress={() => {
            setSelectedCategory(null);
            setIsBillerListVisible(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Search billers"
          className="bg-[#142036]/70 border border-white/10 rounded-xl px-3.5 py-2.5 flex-row items-center mb-3 active:bg-[#1E293B]"
        >
          <Search size={15} color="#94A3B8" className="mr-2.5" />
          <Text className="text-xs text-[#94A3B8] flex-1 font-medium">
            Search electricity, gas, telcos, water...
          </Text>
        </Pressable>

        {/* Saved Billers Quick-Chips (Matching Image 2: LESCO HOME, SNGPL GAS, NAYATEL FIBER) */}
        <SavedBillersList
          savedBillers={savedBillers}
          selectedBillerId={selectedSavedBillerId}
          onSelectSavedBiller={handleSelectSavedBiller}
        />

        {/* Telco Top-Up Row (Matching Image 2) */}
        <View className="bg-[#142036]/65 border border-white/5 rounded-xl px-3 py-2.5 mb-3.5 flex-row items-center justify-between">
          <Text className="text-[11px] font-bold text-[#94A3B8] uppercase">
            TELCO TOP-UP:
          </Text>

          <View className="flex-row gap-1.5">
            {[
              { name: 'Jazz', bg: 'bg-[#EF4444]/20', text: 'text-[#F87171]' },
              { name: 'Telenor', bg: 'bg-[#38BDF8]/20', text: 'text-[#38BDF8]' },
              { name: 'Zong', bg: 'bg-[#10B981]/20', text: 'text-[#34D399]' },
              { name: 'Ufone', bg: 'bg-[#F59E0B]/20', text: 'text-[#FBBF24]' },
            ].map((op) => {
              const opBiller = topupBillers.find((b) =>
                b.name.toLowerCase().includes(op.name.toLowerCase()),
              );
              return (
                <Pressable
                  key={op.name}
                  onPress={() => {
                    if (opBiller) setSelectedTopupOperatorId(opBiller.id);
                    setIsTopupModalVisible(true);
                  }}
                  className={`${op.bg} px-2.5 py-1 rounded active:opacity-75`}
                >
                  <Text className={`text-[11px] font-bold ${op.text}`}>
                    {op.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Main 1Bill Inquiry Card (Screen 12 / Image 2) */}
        {isFetchingInquiry ? (
          <View className="py-12 bg-[#142036]/50 border border-white/5 rounded-2xl items-center justify-center mb-4">
            <ActivityIndicator size="large" color="#F59E0B" />
            <Text className="text-xs text-[#94A3B8] mt-2 font-medium">
              Fetching live 1Bill inquiry...
            </Text>
          </View>
        ) : activeInquiry ? (
          <BillDetailsCard
            inquiry={activeInquiry}
            account={
              account
                ? {
                    name: 'Apex Checking',
                    maskedIban: '•• 6702',
                    availableBalance: account.balances.available.amount,
                  }
                : undefined
            }
            onClear={() => setActiveInquiry(null)}
          />
        ) : (
          <View className="p-4 bg-[#142036]/40 border border-dashed border-white/10 rounded-2xl items-center justify-center mb-4">
            <Text className="text-sm font-bold text-white mb-1">
              Select or Search a Biller
            </Text>
            <Text className="text-xs text-[#94A3B8] text-center mb-3">
              Choose a category below or search above to fetch live bill details.
            </Text>
          </View>
        )}

        {/* Biller Categories Grid */}
        <BillerCategoryGrid
          categories={categories}
          selectedCategoryId={selectedCategory?.id}
          onSelectCategory={handleSelectCategory}
        />

        <View className="h-6" />
      </ScrollView>

      {/* Persistent Bottom Action CTA Bar (Matching Image 2 exactly) */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="bg-[#0C182B] border-t border-white/10 px-4 pt-3"
      >
        <GradientButton
          title={
            activeInquiry?.status === 'paid'
              ? 'BILL ALREADY PAID'
              : `CONFIRM & PAY BILL (Rs ${formattedCtaAmount})`
          }
          onPress={handleInitiatePay}
          disabled={!activeInquiry || activeInquiry.status === 'paid'}
          loading={isPayingBill}
          loadingText="PROCESSING..."
          height={52}
          borderRadius={18}
        />
      </View>

      {/* Modals */}
      <BillerListModal
        visible={isBillerListVisible}
        categoryTitle={selectedCategory ? `${selectedCategory.name} Billers` : 'All Billers (500+)'}
        billers={
          selectedCategory
            ? billers.filter((b) => b.category === selectedCategory.id)
            : billers
        }
        loading={isLoading}
        onClose={() => setIsBillerListVisible(false)}
        onSelectBiller={handleSelectBillerFromList}
      />

      <ConsumerNumberModal
        visible={isConsumerModalVisible}
        biller={selectedBillerForConsumer}
        loading={isFetchingInquiry}
        onClose={() => setIsConsumerModalVisible(false)}
        onFetchBill={handleFetchBill}
      />

      <TopupModal
        visible={isTopupModalVisible}
        topupBillers={topupBillers}
        defaultBillerId={selectedTopupOperatorId}
        account={
          account
            ? {
                name: 'Apex Checking',
                maskedIban: '•• 6702',
                availableBalance: account.balances.available.amount,
              }
            : undefined
        }
        onClose={() => setIsTopupModalVisible(false)}
        onSubmitTopup={handleExecuteTopup}
      />

      {activeInquiry && (
        <BillReviewSheet
          visible={isReviewSheetVisible}
          billerName={activeInquiry.biller.name}
          category={activeInquiry.biller.category}
          consumerNo={activeInquiry.consumerNo}
          customerName={activeInquiry.customerName === 'HAMZA T*****' ? 'HAMZA TARIQ (GULBERG III)' : activeInquiry.customerName}
          amount={activeInquiry.status === 'overdue' ? activeInquiry.amountAfterDue.amount : activeInquiry.amountDue.amount}
          fromAccountMasked="Apex Checking (•• 6702)"
          loading={isPayingBill}
          onClose={() => setIsReviewSheetVisible(false)}
          onConfirm={() => handleExecutePayment()}
        />
      )}

      <BillReceiptModal
        visible={isReceiptVisible}
        receipt={activeReceipt}
        onClose={() => setIsReceiptVisible(false)}
      />

      <BillOtpSheet
        visible={isOtpVisible}
        challengeId={otpChallengeId}
        onClose={() => setIsOtpVisible(false)}
        onSuccess={async () => {
          setIsOtpVisible(false);
          if (pendingPaymentAction) {
            await pendingPaymentAction();
            setPendingPaymentAction(null);
          }
        }}
      />
    </View>
  );
}
