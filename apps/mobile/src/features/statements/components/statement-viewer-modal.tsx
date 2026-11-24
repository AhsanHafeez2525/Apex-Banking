import React, { useState } from 'react';
import { Modal, ActivityIndicator, Alert, Share } from 'react-native';
import { View, Text, Pressable, SafeAreaView, ScrollView } from '@/tw';
import { X, Share2, Download, ShieldCheck, FileText, CheckCircle2 } from 'lucide-react-native';
import { StatementItem } from '../types';

interface StatementViewerModalProps {
  visible: boolean;
  item: StatementItem | null;
  onClose: () => void;
}

export function StatementViewerModal({
  visible,
  item,
  onClose,
}: StatementViewerModalProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  if (!item) return null;

  const [yearStr, monthStr] = item.month.split('-');
  const monthName = new Date(Date.UTC(parseInt(yearStr), parseInt(monthStr) - 1, 1)).toLocaleString(
    'en-US',
    { month: 'long' },
  );

  const handleShare = async () => {
    try {
      await Share.share({
        title: `Apex Banking Statement - ${monthName} ${yearStr}`,
        message: `Apex Banking e-Statement for ${monthName} ${yearStr} (Confidential). Available securely through Apex Banking app.`,
      });
    } catch (err: any) {
      console.warn('Share error', err);
    }
  };

  const handleSave = () => {
    setIsDownloading(true);
    setTimeout(() => {
      setIsDownloading(false);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
      Alert.alert(
        'Statement Saved',
        `Official statement for ${monthName} ${yearStr} has been saved to secure downloads.`,
      );
    }, 1200);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View className="flex-1 bg-[#080D1A]">
        <SafeAreaView className="flex-1">
          {/* Header */}
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-white/[0.08]">
            <View className="flex-row items-center">
              <Pressable
                onPress={onClose}
                className="w-10 h-10 rounded-full bg-slate-800/80 items-center justify-center mr-3 active:opacity-75"
                accessibilityLabel="Close viewer"
              >
                <X size={20} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
              <View>
                <Text className="text-[17px] font-bold text-white tracking-tight">
                  {monthName} {yearStr}
                </Text>
                <Text className="text-[12px] font-medium text-slate-400">
                  e-Statement · Official PDF
                </Text>
              </View>
            </View>

            <View className="flex-row items-center space-x-2">
              <Pressable
                onPress={handleShare}
                className="w-10 h-10 rounded-full bg-slate-800/80 items-center justify-center active:opacity-75 mr-2"
                accessibilityLabel="Share statement"
              >
                <Share2 size={18} color="#38BDF8" strokeWidth={2.2} />
              </Pressable>

              <Pressable
                onPress={handleSave}
                disabled={isDownloading}
                className="w-10 h-10 rounded-full bg-slate-800/80 items-center justify-center active:opacity-75"
                accessibilityLabel="Save statement"
              >
                {isDownloading ? (
                  <ActivityIndicator size="small" color="#10B981" />
                ) : (
                  <Download size={18} color="#10B981" strokeWidth={2.2} />
                )}
              </Pressable>
            </View>
          </View>

          {/* PDF Preview Simulated Container */}
          <ScrollView
            contentContainerClassName="p-5 pb-10"
            showsVerticalScrollIndicator={false}
          >
            {/* Security Banner */}
            <View className="flex-row items-center bg-cyan-950/40 border border-cyan-500/25 p-3.5 rounded-2xl mb-5">
              <ShieldCheck size={20} color="#38BDF8" strokeWidth={2.2} />
              <Text className="text-[12px] font-medium text-cyan-200 ml-2.5 flex-1 leading-4">
                Official encrypted statement issued under SBP digital banking guidelines. Link valid for 5 minutes.
              </Text>
            </View>

            {/* Document Sheet Simulation */}
            <View className="bg-white rounded-2xl p-6 shadow-2xl mb-6">
              {/* Bank Header */}
              <View className="flex-row justify-between items-start border-b border-slate-200 pb-4 mb-4">
                <View>
                  <Text className="text-[18px] font-black text-slate-900 tracking-tight">
                    APEX BANKING
                  </Text>
                  <Text className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                    Official Account Statement
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-[12px] font-bold text-slate-900">PKR Account</Text>
                  <Text className="text-[11px] text-slate-500">PK36 SCBL •• 6702</Text>
                </View>
              </View>

              {/* Customer & Period Details */}
              <View className="bg-slate-50 p-4 rounded-xl mb-5">
                <View className="flex-row justify-between mb-2">
                  <Text className="text-[12px] text-slate-500 font-medium">Account Title</Text>
                  <Text className="text-[12px] text-slate-900 font-bold">Muhammad Hamza</Text>
                </View>
                <View className="flex-row justify-between mb-2">
                  <Text className="text-[12px] text-slate-500 font-medium">Statement Period</Text>
                  <Text className="text-[12px] text-slate-900 font-bold">
                    01 {monthName.slice(0, 3)} - 31 {monthName.slice(0, 3)} {yearStr}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-[12px] text-slate-500 font-medium">Currency</Text>
                  <Text className="text-[12px] text-slate-900 font-bold">PKR (Pakistani Rupee)</Text>
                </View>
              </View>

              {/* Balance Summary Box */}
              <View className="flex-row justify-between border-t border-b border-slate-200 py-3.5 mb-5">
                <View>
                  <Text className="text-[11px] uppercase font-bold text-slate-400">Opening</Text>
                  <Text className="text-[14px] font-extrabold text-slate-900 mt-0.5">
                    Rs {item.openingBalance || '1,549,250.00'}
                  </Text>
                </View>
                <View>
                  <Text className="text-[11px] uppercase font-bold text-slate-400">Credits</Text>
                  <Text className="text-[14px] font-extrabold text-emerald-600 mt-0.5">
                    +Rs {item.totalCredits || '350,000.00'}
                  </Text>
                </View>
                <View>
                  <Text className="text-[11px] uppercase font-bold text-slate-400">Closing</Text>
                  <Text className="text-[14px] font-extrabold text-slate-900 mt-0.5">
                    Rs {item.closingBalance || '1,899,250.00'}
                  </Text>
                </View>
              </View>

              {/* Transactions Preview Table */}
              <Text className="text-[12px] font-black uppercase tracking-wider text-slate-700 mb-2">
                Transaction History
              </Text>
              <View className="border border-slate-200 rounded-lg overflow-hidden">
                <View className="flex-row bg-slate-100 p-2.5 border-b border-slate-200">
                  <Text className="w-16 text-[11px] font-bold text-slate-600">Date</Text>
                  <Text className="flex-1 text-[11px] font-bold text-slate-600">Particulars</Text>
                  <Text className="w-24 text-right text-[11px] font-bold text-slate-600">Amount (PKR)</Text>
                </View>

                <View className="flex-row p-2.5 border-b border-slate-100 items-center">
                  <Text className="w-16 text-[11px] text-slate-500">01 {monthName.slice(0, 3)}</Text>
                  <Text className="flex-1 text-[11px] font-medium text-slate-800">
                    Salary Credit · Systems Ltd
                  </Text>
                  <Text className="w-24 text-right text-[11px] font-bold text-emerald-600">
                    +350,000.00
                  </Text>
                </View>

                <View className="flex-row p-2.5 items-center">
                  <Text className="w-16 text-[11px] text-slate-500">12 {monthName.slice(0, 3)}</Text>
                  <Text className="flex-1 text-[11px] font-medium text-slate-800">
                    LESCO Electricity Bill
                  </Text>
                  <Text className="w-24 text-right text-[11px] font-bold text-red-600">
                    -18,450.00
                  </Text>
                </View>
              </View>

              {/* Footer Verification */}
              <View className="mt-6 pt-4 border-t border-slate-100 flex-row justify-between items-center">
                <Text className="text-[10px] text-slate-400">
                  SHA256: 4a5e1e...8f71 · Page 1 of 1
                </Text>
                <View className="flex-row items-center">
                  <CheckCircle2 size={12} color="#10B981" />
                  <Text className="text-[10px] font-bold text-emerald-600 ml-1">
                    Digitally Verified
                  </Text>
                </View>
              </View>
            </View>

            {/* Bottom Actions */}
            <Pressable
              onPress={handleShare}
              className="bg-[#38BDF8] py-4 rounded-2xl items-center justify-center flex-row active:opacity-85 shadow-lg mb-3"
            >
              <Share2 size={18} color="#080D1A" strokeWidth={2.4} />
              <Text className="text-[15px] font-bold text-[#080D1A] ml-2">
                Share Official PDF
              </Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              className="bg-slate-800/80 border border-white/10 py-3.5 rounded-2xl items-center justify-center active:opacity-75"
            >
              <Text className="text-[14px] font-semibold text-slate-300">Close</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
