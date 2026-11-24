import React, { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { View, Text, Pressable, FlatList } from '@/tw';
import { SavedBiller } from '../types';

interface SavedBillersListProps {
  savedBillers: SavedBiller[];
  selectedBillerId?: string;
  onSelectSavedBiller: (saved: SavedBiller) => void;
}

export const SavedBillersList: React.FC<SavedBillersListProps> = ({
  savedBillers,
  selectedBillerId,
  onSelectSavedBiller,
}) => {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const visibleItems = savedBillers.slice(0, page * pageSize);
  const hasMore = visibleItems.length < savedBillers.length;

  const handleEndReached = () => {
    if (hasMore) {
      setPage((prev) => prev + 1);
    }
  };

  if (!savedBillers || savedBillers.length === 0) {
    return null;
  }

  return (
    <View className="mb-3">
      <FlatList
        data={visibleItems}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          hasMore ? (
            <View className="justify-center items-center px-2">
              <ActivityIndicator size="small" color="#F59E0B" />
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const isSelected =
            selectedBillerId === item.billerId ||
            selectedBillerId === item.id ||
            item.nickname.toLowerCase().includes('lesco');

          return (
            <Pressable
              onPress={() => onSelectSavedBiller(item)}
              accessibilityRole="button"
              accessibilityLabel={`Select ${item.nickname}`}
              style={({ pressed }) => [
                {
                  opacity: pressed ? 0.85 : 1,
                  ...(pressed ? { transform: [{ scale: 0.96 }] } : {}),
                },
              ]}
              className={`mr-2 px-3 py-1.5 rounded-full border items-center justify-center ${
                isSelected
                  ? 'bg-[#F59E0B]/15 border-[#F59E0B]/50'
                  : 'bg-[#142036]/70 border-white/10 active:bg-[#1E293B]'
              }`}
            >
              <Text
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  isSelected ? 'text-[#F59E0B]' : 'text-[#CBD5E1]'
                }`}
              >
                {item.nickname.toUpperCase()}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
};
