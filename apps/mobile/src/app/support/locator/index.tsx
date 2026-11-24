import React, { useState, useEffect } from 'react';
import { FlatList, RefreshControl, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { View, Text, Pressable } from '@/tw';
import {
  ArrowLeft,
  MapPin,
  List,
  Navigation,
  ChevronDown,
  Building,
  CreditCard,
  Sparkles,
} from 'lucide-react-native';
import {
  supportApi,
  Branch,
  BranchCard,
} from '@/features/support';

export default function BranchLocatorScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedType, setSelectedType] = useState<'all' | 'branch' | 'atm'>('all');
  const [cities, setCities] = useState<string[]>(['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad']);
  const [selectedCity, setSelectedCity] = useState<string>('Lahore');
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadLocations = () => {
    setIsLoading(true);
    supportApi
      .getBranches({
        lat: 31.5102,
        lng: 74.3441,
        type: selectedType,
        city: selectedCity,
      })
      .then(setBranches)
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    supportApi.getCities().then(setCities);
  }, []);

  useEffect(() => {
    loadLocations();
  }, [selectedType, selectedCity]);

  return (
    <View className="flex-1 bg-[#080D1A]">
      {/* Header */}
      <View
        style={{ paddingTop: Math.max(insets.top + 8, 48) }}
        className="px-4 pb-3 border-b border-white/5 bg-[#080D1A]"
      >
        <View className="flex-row items-center justify-between mb-3">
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
                Branch & ATM Locator
              </Text>
              <Text className="text-xs text-[#94A3B8]">
                Find 24/7 cash express & priority lounges
              </Text>
            </View>
          </View>

          {/* Segmented Toggle: Map / List */}
          <View className="flex-row bg-[#142036] p-1 rounded-xl border border-white/10">
            <Pressable
              onPress={() => setViewMode('list')}
              className={`px-3 py-1 rounded-lg ${
                viewMode === 'list' ? 'bg-[#38BDF8]' : 'bg-transparent'
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  viewMode === 'list' ? 'text-[#090E17]' : 'text-[#94A3B8]'
                }`}
              >
                List
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setViewMode('map')}
              className={`px-3 py-1 rounded-lg ${
                viewMode === 'map' ? 'bg-[#38BDF8]' : 'bg-transparent'
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  viewMode === 'map' ? 'text-[#090E17]' : 'text-[#94A3B8]'
                }`}
              >
                Radar
              </Text>
            </Pressable>
          </View>
        </View>

        {/* City Selector Pill & Filter Chips */}
        <View className="flex-row items-center justify-between gap-2">
          {/* City Selector */}
          <Pressable
            onPress={() => setIsCityDropdownOpen(!isCityDropdownOpen)}
            className="flex-row items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1.5 rounded-full"
          >
            <MapPin size={12} color="#38BDF8" />
            <Text className="text-xs font-bold text-white">
              City: {selectedCity}
            </Text>
            <ChevronDown size={12} color="#94A3B8" />
          </Pressable>

          {/* Type Filters */}
          <View className="flex-row gap-1.5">
            {(['all', 'atm', 'branch'] as const).map((t) => {
              const isSelected = selectedType === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setSelectedType(t)}
                  className={`px-2.5 py-1.5 rounded-full border ${
                    isSelected
                      ? 'bg-[#38BDF8]/20 border-[#38BDF8]'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-bold uppercase ${
                      isSelected ? 'text-[#38BDF8]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {t === 'all' ? 'All' : t === 'atm' ? 'ATMs' : 'Branches'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* City Dropdown Menu */}
        {isCityDropdownOpen && (
          <View className="mt-2 bg-[#142036] border border-white/15 rounded-2xl p-2 gap-1 shadow-2xl">
            {cities.map((city) => (
              <Pressable
                key={city}
                onPress={() => {
                  setSelectedCity(city);
                  setIsCityDropdownOpen(false);
                }}
                className={`p-2.5 rounded-xl ${
                  selectedCity === city ? 'bg-[#38BDF8]/15' : 'bg-transparent'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    selectedCity === city ? 'text-[#38BDF8]' : 'text-[#CBD5E1]'
                  }`}
                >
                  {city}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Radar Map View Simulation / List View */}
      {viewMode === 'map' ? (
        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          {/* Radar Stylized View */}
          <View className="bg-[#142036]/80 border border-white/10 rounded-3xl p-6 items-center justify-center mb-4 relative overflow-hidden">
            <View className="w-48 h-48 rounded-full border border-[#38BDF8]/20 items-center justify-center mb-2">
              <View className="w-32 h-32 rounded-full border border-[#38BDF8]/30 items-center justify-center">
                <View className="w-16 h-16 rounded-full bg-[#38BDF8]/10 border border-[#38BDF8]/40 items-center justify-center">
                  <View className="w-4 h-4 rounded-full bg-[#38BDF8] shadow-lg shadow-[#38BDF8]" />
                </View>
              </View>
            </View>

            <Text className="text-sm font-black text-white mb-0.5">
              Live Location Radar
            </Text>
            <Text className="text-xs text-[#94A3B8] text-center mb-3">
              Showing {branches.length} locations near {selectedCity}
            </Text>

            <View className="flex-row items-center gap-4">
              <View className="flex-row items-center gap-1.5">
                <View className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
                <Text className="text-xs text-[#CBD5E1]">24/7 ATM</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <View className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                <Text className="text-xs text-[#CBD5E1]">Branch & Lounge</Text>
              </View>
            </View>
          </View>

          {/* Quick list below map */}
          {branches.map((b) => (
            <BranchCard key={b.id} branch={b} />
          ))}
        </ScrollView>
      ) : (
        <FlatList
          data={branches}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={loadLocations}
              tintColor="#38BDF8"
              colors={['#38BDF8']}
            />
          }
          renderItem={({ item }) => <BranchCard branch={item} />}
        />
      )}
    </View>
  );
}
