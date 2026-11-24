import React, { useState, useEffect, useCallback } from 'react';
import { FlatList, RefreshControl, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { View, Text, Pressable } from '@/tw';
import {
  ArrowLeft,
  Plus,
  Clock,
  AlertCircle,
  FileQuestion,
  ShieldAlert,
} from 'lucide-react-native';
import {
  supportApi,
  Complaint,
  ComplaintStatusPill,
} from '@/features/support';

export default function ComplaintsListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadComplaints = useCallback(async () => {
    try {
      const data = await supportApi.getComplaints();
      setComplaints(data);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadComplaints();
  };

  const formatDue = (isoString: string) => {
    const due = new Date(isoString);
    const now = new Date();
    const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 3600 * 24));
    if (diffDays <= 0) return 'Past SLA Due';
    return `Due in ${diffDays} business days`;
  };

  return (
    <View className="flex-1 bg-[#080D1A]">
      {/* Header */}
      <View
        style={{ paddingTop: Math.max(insets.top + 8, 48) }}
        className="px-4 pb-3 flex-row items-center justify-between border-b border-white/5 bg-[#080D1A]"
      >
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back"
            className="w-9 h-9 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
          >
            <ArrowLeft size={18} color="#FFFFFF" />
          </Pressable>
          <View>
            <Text className="text-xl font-black text-white">
              My Complaints
            </Text>
            <Text className="text-xs text-[#94A3B8]">
              Official SBP-compliant tracking
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.push('/support/complaints/new')}
          accessibilityRole="button"
          accessibilityLabel="File new complaint"
          className="flex-row items-center gap-1 bg-[#F59E0B]/15 border border-[#F59E0B]/30 px-3 py-1.5 rounded-full active:bg-[#F59E0B]/30"
        >
          <Plus size={14} color="#F59E0B" />
          <Text className="text-xs font-bold text-[#F59E0B]">
            New Ticket
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={complaints}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#F59E0B"
            colors={['#F59E0B']}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/support/complaints/${item.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`Complaint ${item.ticketNo}, ${item.subject}`}
            className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-3 active:bg-white/10"
          >
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-[11px] font-mono font-bold text-[#38BDF8]">
                {item.ticketNo}
              </Text>
              <ComplaintStatusPill status={item.status} />
            </View>

            <Text className="text-xs font-bold text-white mb-1">
              {item.subject}
            </Text>

            <Text className="text-xs text-[#94A3B8] mb-3" numberOfLines={2} style={{ lineHeight: 18 }}>
              {item.description}
            </Text>

            <View className="flex-row items-center justify-between pt-2 border-t border-white/5">
              <View className="flex-row items-center gap-1.5">
                <Clock size={12} color="#94A3B8" />
                <Text className="text-[10px] text-[#CBD5E1]">
                  {formatDue(item.slaDueAt)}
                </Text>
              </View>

              <Text className="text-[10px] text-[#64748B]">
                {item.categoryName}
              </Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View className="py-24 items-center justify-center px-6">
              <View className="w-14 h-14 rounded-full bg-white/5 items-center justify-center mb-3 border border-white/10">
                <FileQuestion size={26} color="#64748B" />
              </View>
              <Text className="text-base font-bold text-white mb-1">
                No Complaints Filed
              </Text>
              <Text className="text-xs text-[#94A3B8] text-center" style={{ lineHeight: 18 }}>
                If you have an issue with a transaction or card, file a complaint to get an official ticket with an SLA due date.
              </Text>
            </View>
          ) : (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#F59E0B" />
            </View>
          )
        }
      />
    </View>
  );
}
