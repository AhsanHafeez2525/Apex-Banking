import React, { useState, useEffect } from 'react';
import { Modal, ActivityIndicator } from 'react-native';
import { View, Text, TextInput, Pressable, FlatList } from '@/tw';
import { Search, X, Building2, Check } from 'lucide-react-native';
import { Bank } from '../types';
import { beneficiariesApi } from '../api/beneficiaries-api';

interface BankPickerModalProps {
  visible: boolean;
  selectedBankCode?: string;
  onSelectBank: (bank: Bank) => void;
  onClose: () => void;
}

export const BankPickerModal: React.FC<BankPickerModalProps> = ({
  visible,
  selectedBankCode,
  onSelectBank,
  onClose,
}) => {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (visible) {
      loadBanks();
    }
  }, [visible]);

  const loadBanks = async () => {
    setLoading(true);
    try {
      const data = await beneficiariesApi.getBanks();
      setBanks(data);
    } catch (err) {
      console.log('Failed to load banks:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredBanks = banks.filter(
    (b) =>
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.code.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/60">
        <View className="h-[75%] bg-[#0D1627] rounded-t-3xl border-t border-white/10 p-5">
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-white/10">
            <View>
              <Text className="text-white font-bold text-lg">Select Bank</Text>
              <Text className="text-slate-400 text-xs">Supported Pakistani clearing banks</Text>
            </View>
            <Pressable
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:opacity-75"
            >
              <X size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Search bar */}
          <View className="flex-row items-center bg-[rgba(20,32,54,0.85)] border border-white/10 rounded-xl px-3 py-2 mt-4 mb-3">
            <Search size={16} color="#94A3B8" />
            <TextInput
              placeholder="Search by bank name or code"
              placeholderTextColor="#64748B"
              value={searchQuery}
              onChangeText={setSearchQuery}
              className="flex-1 text-white text-sm ml-2"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <X size={14} color="#94A3B8" />
              </Pressable>
            )}
          </View>

          {/* Banks virtualized list */}
          {loading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator color="#38BDF8" size="large" />
              <Text className="text-slate-400 text-xs mt-3">Loading bank directory...</Text>
            </View>
          ) : (
            <FlatList
              data={filteredBanks}
              keyExtractor={(item) => item.code}
              initialNumToRender={10}
              maxToRenderPerBatch={10}
              windowSize={5}
              renderItem={({ item }) => {
                const isSelected = selectedBankCode === item.code;
                return (
                  <Pressable
                    onPress={() => {
                      onSelectBank(item);
                      onClose();
                    }}
                    className={`flex-row items-center justify-between p-3.5 mb-2 rounded-xl border ${
                      isSelected
                        ? 'bg-sky-500/15 border-sky-400/40'
                        : 'bg-[rgba(20,32,54,0.70)] border-white/5 active:bg-white/10'
                    }`}
                  >
                    <View className="flex-row items-center flex-1 mr-2">
                      <View className="w-9 h-9 rounded-full bg-white/5 items-center justify-center mr-3 border border-white/10">
                        <Building2 size={16} color="#38BDF8" />
                      </View>
                      <View className="flex-1">
                        <Text className="text-white font-semibold text-sm" numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text className="text-slate-400 text-xs mt-0.5">
                          Code: {item.code} · IMD: {item.imd}
                        </Text>
                      </View>
                    </View>
                    {isSelected && (
                      <View className="w-6 h-6 rounded-full bg-[#10B981] items-center justify-center">
                        <Check size={14} color="#FFFFFF" strokeWidth={3} />
                      </View>
                    )}
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <View className="items-center justify-center py-10">
                  <Text className="text-slate-400 text-sm">No banks found for "{searchQuery}"</Text>
                </View>
              }
            />
          )}
        </View>
      </View>
    </Modal>
  );
};
