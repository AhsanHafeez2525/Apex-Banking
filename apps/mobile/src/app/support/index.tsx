import React, { useState, useEffect } from 'react';
import { Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { View, Text, Pressable, ScrollView, TextInput } from '@/tw';
import {
  ArrowLeft,
  Search,
  MessageSquareWarning,
  MapPin,
  PhoneCall,
  ShieldAlert,
  FileQuestion,
  ChevronRight,
  Sparkles,
} from 'lucide-react-native';
import {
  supportApi,
  FaqCategory,
  FaqItem,
  FaqAccordion,
} from '@/features/support';

export default function SupportHubScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<FaqCategory[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string | undefined>();
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [openComplaintsCount, setOpenComplaintsCount] = useState(1);

  useEffect(() => {
    Promise.all([
      supportApi.getFaqCategories(),
      supportApi.getFaqs(),
      supportApi.getComplaints(),
    ]).then(([cats, fList, comps]) => {
      setCategories(cats);
      setFaqs(fList);
      const open = comps.filter((c) => c.status !== 'resolved' && c.status !== 'closed').length;
      setOpenComplaintsCount(open);
    });
  }, []);

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    supportApi.getFaqs(selectedCatId, text).then(setFaqs);
  };

  const handleSelectCategory = (catId?: string) => {
    const next = selectedCatId === catId ? undefined : catId;
    setSelectedCatId(next);
    supportApi.getFaqs(next, searchQuery).then(setFaqs);
  };

  const handleCallHelpline = () => {
    Linking.openURL('tel:021111222333').catch(() => {});
  };

  return (
    <View className="flex-1 bg-[#080D1A]">
      {/* Header */}
      <View
        style={{ paddingTop: Math.max(insets.top + 8, 48) }}
        className="px-4 pb-3 flex-row items-center gap-3 border-b border-white/5 bg-[#080D1A]"
      >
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
            Help & Support
          </Text>
          <Text className="text-xs text-[#94A3B8]">
            24/7 self-service and official resolution
          </Text>
        </View>
      </View>

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        {/* Search Input Box */}
        <View className="flex-row items-center bg-[#142036] border border-white/15 rounded-2xl px-3.5 py-2.5 mb-4 shadow-sm">
          <Search size={16} color="#94A3B8" className="mr-2" />
          <TextInput
            placeholder="Search FAQs, raast limit, bill payment..."
            placeholderTextColor="#64748B"
            value={searchQuery}
            onChangeText={handleSearch}
            className="flex-1 text-xs text-white"
          />
        </View>

        {/* Quick Action Cards Grid */}
        <View className="flex-row gap-3 mb-4">
          {/* Raise Complaint Card */}
          <Pressable
            onPress={() => router.push('/support/complaints/new')}
            accessibilityRole="button"
            accessibilityLabel="Raise a complaint"
            className="flex-1 bg-[#142036]/70 border border-white/10 rounded-2xl p-3.5 active:bg-white/10"
          >
            <View className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 items-center justify-center mb-2">
              <MessageSquareWarning size={18} color="#F59E0B" />
            </View>
            <Text className="text-xs font-bold text-white mb-0.5">
              File Complaint
            </Text>
            <Text className="text-[10px] text-[#94A3B8]">
              Tracked with SBP SLA
            </Text>
          </Pressable>

          {/* My Complaints Card */}
          <Pressable
            onPress={() => router.push('/support/complaints')}
            accessibilityRole="button"
            accessibilityLabel="View my complaints"
            className="flex-1 bg-[#142036]/70 border border-white/10 rounded-2xl p-3.5 active:bg-white/10"
          >
            <View className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/30 items-center justify-center mb-2 relative">
              <FileQuestion size={18} color="#38BDF8" />
              {openComplaintsCount > 0 && (
                <View className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#38BDF8] items-center justify-center">
                  <Text className="text-[9px] font-black text-[#090E17]">
                    {openComplaintsCount}
                  </Text>
                </View>
              )}
            </View>
            <Text className="text-xs font-bold text-white mb-0.5">
              My Complaints
            </Text>
            <Text className="text-[10px] text-[#94A3B8]">
              {openComplaintsCount} open ticket
            </Text>
          </Pressable>
        </View>

        {/* Locator & Helpline Row */}
        <View className="flex-row gap-3 mb-5">
          {/* Branch / ATM Locator */}
          <Pressable
            onPress={() => router.push('/support/locator')}
            accessibilityRole="button"
            accessibilityLabel="Find nearest ATM or branch"
            className="flex-1 bg-[#142036]/70 border border-white/10 rounded-2xl p-3.5 active:bg-white/10"
          >
            <View className="w-9 h-9 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 items-center justify-center mb-2">
              <MapPin size={18} color="#10B981" />
            </View>
            <Text className="text-xs font-bold text-white mb-0.5">
              Branch & ATM
            </Text>
            <Text className="text-[10px] text-[#94A3B8]">
              Find nearest locations
            </Text>
          </Pressable>

          {/* Call 24/7 Helpline */}
          <Pressable
            onPress={handleCallHelpline}
            accessibilityRole="button"
            accessibilityLabel="Call 24/7 Helpline"
            className="flex-1 bg-[#142036]/70 border border-white/10 rounded-2xl p-3.5 active:bg-white/10"
          >
            <View className="w-9 h-9 rounded-xl bg-[#A855F7]/15 border border-[#A855F7]/30 items-center justify-center mb-2">
              <PhoneCall size={18} color="#A855F7" />
            </View>
            <Text className="text-xs font-bold text-white mb-0.5">
              24/7 Helpline
            </Text>
            <Text className="text-[10px] text-[#94A3B8]">
              021-111-222-333
            </Text>
          </Pressable>
        </View>

        {/* FAQ Categories Chips */}
        <Text className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider mb-2 px-1">
          Frequently Asked Questions
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => handleSelectCategory(undefined)}
              className={`px-3 py-1.5 rounded-full border ${
                !selectedCatId ? 'bg-[#38BDF8]/20 border-[#38BDF8]' : 'bg-white/5 border-white/10'
              }`}
            >
              <Text className={`text-xs font-bold ${!selectedCatId ? 'text-[#38BDF8]' : 'text-[#94A3B8]'}`}>
                All
              </Text>
            </Pressable>
            {categories.map((c) => {
              const isSelected = selectedCatId === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => handleSelectCategory(c.id)}
                  className={`px-3 py-1.5 rounded-full border ${
                    isSelected ? 'bg-[#38BDF8]/20 border-[#38BDF8]' : 'bg-white/5 border-white/10'
                  }`}
                >
                  <Text className={`text-xs font-bold ${isSelected ? 'text-[#38BDF8]' : 'text-[#94A3B8]'}`}>
                    {c.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* FAQs List */}
        <View className="mb-8">
          {faqs.map((f) => (
            <FaqAccordion key={f.id} faq={f} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
