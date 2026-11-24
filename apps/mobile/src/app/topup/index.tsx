import React, { useState, useEffect } from 'react';
import { ScrollView, RefreshControl, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { View, Text, Pressable } from '@/tw';
import { ArrowLeft, Smartphone, ShieldCheck } from 'lucide-react-native';
import {
  billsApi,
  Biller,
  BillReceipt,
  TopupModal,
  BillReceiptModal,
} from '@/features/bills';
import { accountsApi } from '@/features/accounts/api/accounts-api';
import { Account } from '@/features/accounts/types';

export default function TopupScreen() {
  const router = useRouter();
  const [topupBillers, setTopupBillers] = useState<Biller[]>([]);
  const [account, setAccount] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeReceipt, setActiveReceipt] = useState<BillReceipt | null>(null);
  const [isReceiptVisible, setIsReceiptVisible] = useState(false);
  const [isTopupModalVisible, setIsTopupModalVisible] = useState(true);

  useEffect(() => {
    Promise.all([
      billsApi.getBillers('mobile_topup'),
      accountsApi.getAccounts().catch(() => ({ data: [] })),
    ]).then(([res, accRes]) => {
      setTopupBillers(res.billers || []);
      if (accRes?.data && accRes.data.length > 0) {
        setAccount(accRes.data[0]);
      }
      setIsLoading(false);
    });
  }, []);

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

      const receipt: BillReceipt = {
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

      setActiveReceipt(receipt);
      setIsReceiptVisible(true);
    } catch (err: any) {
      Alert.alert('Top-Up Failed', err.message || 'Mobile top-up failed.');
    }
  };

  return (
    <View className="flex-1 bg-[#080D1A]">
      <View className="pt-12 px-4 pb-3 bg-[#080D1A] border-b border-white/5 flex-row items-center justify-between">
        <Pressable
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full bg-white/5 items-center justify-center active:bg-white/10"
        >
          <ArrowLeft size={18} color="#FFFFFF" />
        </Pressable>

        <Text className="text-base font-black text-white">
          Mobile Top-Up
        </Text>

        <View className="w-9" />
      </View>

      <TopupModal
        visible={isTopupModalVisible}
        topupBillers={topupBillers}
        account={
          account
            ? {
                name: account.name,
                maskedIban: account.maskedIban,
                availableBalance: account.balances.available.amount,
              }
            : undefined
        }
        onClose={() => router.back()}
        onSubmitTopup={handleExecuteTopup}
      />

      <BillReceiptModal
        visible={isReceiptVisible}
        receipt={activeReceipt}
        onClose={() => {
          setIsReceiptVisible(false);
          router.replace('/bills');
        }}
      />
    </View>
  );
}
