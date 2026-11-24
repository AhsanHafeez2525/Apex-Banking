import React, { useState, useMemo } from 'react';
import { Modal, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable, TextInput, FlatList } from '@/tw';
import { Search, X, Zap, ShieldCheck } from 'lucide-react-native';
import { Biller } from '../types';

interface BillerListModalProps {
  visible: boolean;
  categoryTitle?: string;
  billers: Biller[];
  loading?: boolean;
  onClose: () => void;
  onSelectBiller: (biller: Biller) => void;
}

export const BillerListModal: React.FC<BillerListModalProps> = ({
  visible,
  categoryTitle = 'Select Biller',
  billers,
  loading = false,
  onClose,
  onSelectBiller,
}) => {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filteredBillers = useMemo(() => {
    if (!searchQuery.trim()) return billers;
    const q = searchQuery.toLowerCase().trim();
    return billers.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.fullName.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q),
    );
  }, [billers, searchQuery]);

  const visibleBillers = useMemo(() => {
    return filteredBillers.slice(0, page * pageSize);
  }, [filteredBillers, page]);

  const hasMore = visibleBillers.length < filteredBillers.length;

  const handleEndReached = () => {
    if (hasMore) {
      setPage((prev) => prev + 1);
    }
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    setPage(1); // Reset pagination on search
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: '#090E17',
          paddingTop: Math.max(insets.top + 8, 48),
        }}
      >
        {/* Header (Safely positioned below Dynamic Island) */}
        <View className="flex-row items-center justify-between px-4 pb-3 border-b border-white/10">
          <View>
            <Text className="text-xl font-black text-white">
              {categoryTitle}
            </Text>
            <Text className="text-xs text-[#94A3B8] mt-0.5">
              {filteredBillers.length} active billers available
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close biller selector"
            className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:bg-white/20"
          >
            <X size={18} color="#94A3B8" />
          </Pressable>
        </View>

        {/* Search Bar */}
        <View className="px-4 py-3">
          <View className="flex-row items-center bg-[#142036] border border-white/10 rounded-xl px-3 py-2.5">
            <Search size={16} color="#94A3B8" />
            <TextInput
              value={searchQuery}
              onChangeText={handleSearchChange}
              placeholder="Search billers (e.g. LESCO, SNGPL, PTCL)..."
              placeholderTextColor="#64748B"
              className="flex-1 ml-2 text-sm text-white"
              autoCapitalize="none"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => handleSearchChange('')}>
                <X size={15} color="#94A3B8" />
              </Pressable>
            )}
          </View>
        </View>

        {/* Virtualized Paginated FlatList (10 by 10) */}
        {loading ? (
          <View className="py-12 items-center justify-center">
            <ActivityIndicator size="large" color="#F59E0B" />
            <Text className="text-xs text-[#94A3B8] mt-2">
              Loading biller catalogue...
            </Text>
          </View>
        ) : (
          <FlatList
            data={visibleBillers}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: Math.max(insets.bottom, 24),
            }}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              hasMore ? (
                <View className="py-4 items-center justify-center flex-row gap-2">
                  <ActivityIndicator size="small" color="#F59E0B" />
                  <Text className="text-xs text-[#94A3B8]">
                    Loading more billers...
                  </Text>
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <View className="py-12 items-center justify-center">
                <Text className="text-sm text-[#94A3B8]">
                  No billers match '{searchQuery}'
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onSelectBiller(item)}
                accessibilityRole="button"
                accessibilityLabel={`Select biller ${item.name}`}
                style={({ pressed }) => [
                  {
                    opacity: pressed ? 0.85 : 1,
                    ...(pressed ? { transform: [{ scale: 0.99 }] } : {}),
                  },
                ]}
                className="mb-2 p-3.5 bg-[#142036]/70 border border-white/5 rounded-xl flex-row items-center justify-between active:bg-[#1E293B]"
              >
                <View className="flex-row items-center flex-1 pr-2">
                  <View className="w-10 h-10 rounded-xl bg-[#38BDF8]/10 items-center justify-center mr-3 border border-[#38BDF8]/20">
                    <Zap size={18} color="#38BDF8" />
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center gap-1.5">
                      <Text className="text-sm font-bold text-white">
                        {item.name}
                      </Text>
                      <ShieldCheck size={12} color="#10B981" />
                    </View>
                    <Text
                      numberOfLines={1}
                      className="text-xs text-[#94A3B8] mt-0.5"
                    >
                      {item.fullName}
                    </Text>
                    <Text className="text-[10px] text-[#64748B] mt-0.5">
                      {item.consumerNoHint}
                    </Text>
                  </View>
                </View>

                <View className="bg-[#38BDF8]/15 px-2.5 py-1 rounded-md">
                  <Text className="text-[10px] font-bold text-[#38BDF8] uppercase">
                    Select
                  </Text>
                </View>
              </Pressable>
            )}
          />
        )}
      </View>
    </Modal>
  );
};
