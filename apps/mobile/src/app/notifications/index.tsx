import React, { useState, useEffect, useCallback } from 'react';
import { FlatList, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { View, Text, Pressable } from '@/tw';
import {
  ArrowLeft,
  CheckCheck,
  BellOff,
  ShieldAlert,
  Info,
} from 'lucide-react-native';
import {
  notificationsApi,
  NotificationItem,
  NotificationRow,
} from '@/features/notifications';

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'transaction' | 'security' | 'info'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await notificationsApi.getNotifications(selectedCategory);
      setNotifications(data);
    } catch (err: any) {
      console.warn('[Notifications Load Error]:', err.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadNotifications();
  };

  const handleMarkAllRead = async () => {
    setIsActionLoading(true);
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: new Date().toISOString() }))
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not mark all as read');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handlePressItem = async (item: NotificationItem) => {
    if (!item.readAt) {
      notificationsApi.markRead(item.id).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, readAt: new Date().toISOString() } : n))
      );
    }

    if (item.deepLink) {
      if (item.deepLink.includes('transactions')) router.push('/(tabs)/transfer');
      else if (item.deepLink.includes('bills')) router.push('/bills');
      else if (item.deepLink.includes('statements')) router.push('/statements');
      else if (item.deepLink.includes('cards')) router.push('/(tabs)/cards');
      else if (item.deepLink.includes('security')) router.push('/(tabs)/profile');
    }
  };

  const categories = [
    { key: 'all', label: 'All' },
    { key: 'transaction', label: 'Transactions' },
    { key: 'security', label: 'Security' },
    { key: 'info', label: 'Updates' },
  ] as const;

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <View className="flex-1 bg-[#080D1A]">
      {/* Top Header Row */}
      <View
        style={{ paddingTop: Math.max(insets.top + 8, 48) }}
        className="px-4 pb-3 bg-[#080D1A] border-b border-white/5"
      >
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Back to previous screen"
              className="w-9 h-9 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
            >
              <ArrowLeft size={18} color="#FFFFFF" />
            </Pressable>
            <View>
              <Text className="text-xl font-black text-white">
                Notifications
              </Text>
              <Text className="text-xs text-[#94A3B8]">
                {unreadCount > 0 ? `${unreadCount} unread alerts` : 'All alerts up to date'}
              </Text>
            </View>
          </View>

          {/* Mark All Read Button */}
          {unreadCount > 0 && (
            <Pressable
              onPress={handleMarkAllRead}
              disabled={isActionLoading}
              accessibilityRole="button"
              accessibilityLabel="Mark all notifications as read"
              className="flex-row items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1.5 rounded-full active:bg-white/20"
            >
              <CheckCheck size={14} color="#38BDF8" />
              <Text className="text-xs font-bold text-[#38BDF8]">
                Mark All Read
              </Text>
            </Pressable>
          )}
        </View>

        {/* Filter Chips Row */}
        <View className="flex-row gap-2">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.key;
            return (
              <Pressable
                key={cat.key}
                onPress={() => setSelectedCategory(cat.key)}
                className={`px-3 py-1.5 rounded-full border ${
                  isSelected
                    ? 'bg-[#38BDF8]/20 border-[#38BDF8]'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    isSelected ? 'text-[#38BDF8]' : 'text-[#94A3B8]'
                  }`}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Main Virtualized List */}
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#38BDF8"
            colors={['#38BDF8']}
          />
        }
        renderItem={({ item }) => (
          <NotificationRow
            item={item}
            onPress={() => handlePressItem(item)}
          />
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View className="py-24 items-center justify-center px-6">
              <View className="w-14 h-14 rounded-full bg-white/5 items-center justify-center mb-3 border border-white/10">
                <BellOff size={26} color="#64748B" />
              </View>
              <Text className="text-base font-bold text-white mb-1">
                No Notifications
              </Text>
              <Text className="text-xs text-[#94A3B8] text-center" style={{ lineHeight: 18 }}>
                We will notify you immediately about transactions, security updates, and statements here.
              </Text>
            </View>
          ) : (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#38BDF8" />
            </View>
          )
        }
        ListFooterComponent={
          notifications.length > 0 ? (
            <View className="pt-3 pb-8 items-center justify-center flex-row gap-1.5 opacity-60">
              <Info size={12} color="#94A3B8" />
              <Text className="text-[11px] text-[#94A3B8]">
                Notifications older than 90 days are automatically cleared (NOT-2)
              </Text>
            </View>
          ) : undefined
        }
      />
    </View>
  );
}
