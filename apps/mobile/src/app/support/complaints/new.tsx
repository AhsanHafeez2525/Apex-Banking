import React, { useState, useEffect } from 'react';
import { ScrollView, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { View, Text, Pressable } from '@/tw';
import {
  ArrowLeft,
  AlertTriangle,
  ShieldCheck,
  Check,
} from 'lucide-react-native';
import { GradientButton } from '@/components/ui/gradient-button';
import {
  supportApi,
  ComplaintCategory,
} from '@/features/support';

export default function NewComplaintScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ transactionId?: string }>();

  const [categories, setCategories] = useState<ComplaintCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supportApi.getComplaintCategories().then((cats) => {
      setCategories(cats);
      if (cats.length > 0) setSelectedCategoryId(cats[0].id);
    });
  }, []);

  const handleSubmit = async () => {
    if (!selectedCategoryId) {
      Alert.alert('Required', 'Please select a complaint category.');
      return;
    }
    if (subject.trim().length < 5) {
      Alert.alert('Required', 'Subject must be at least 5 characters.');
      return;
    }
    if (description.trim().length < 20) {
      Alert.alert('Required', 'Description must be at least 20 characters.');
      return;
    }

    setLoading(true);
    try {
      const complaint = await supportApi.createComplaint({
        categoryId: selectedCategoryId,
        subject: subject.trim(),
        description: description.trim(),
        transactionId: params.transactionId,
      });

      Alert.alert(
        'Complaint Registered',
        `Ticket ${complaint.ticketNo} created successfully.\n\nOur team is working on it under official SBP timeline.`,
        [
          {
            text: 'View Ticket',
            onPress: () => router.replace(`/support/complaints/${complaint.id}`),
          },
        ],
      );
    } catch (err: any) {
      Alert.alert('Submission Error', err.message || 'Could not submit complaint.');
    } finally {
      setLoading(false);
    }
  };

  const selectedCat = categories.find((c) => c.id === selectedCategoryId);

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
            File a Complaint
          </Text>
          <Text className="text-xs text-[#94A3B8]">
            SBP regulatory complaint handling
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          {/* Anti-Fraud Security Warning per SUP-2 */}
          <View className="bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-2xl p-4 mb-4 flex-row items-start gap-2.5">
            <AlertTriangle size={18} color="#EF4444" className="mt-0.5" />
            <View className="flex-1">
              <Text className="text-xs font-bold text-[#EF4444] mb-0.5">
                Security Advisory
              </Text>
              <Text className="text-xs text-[#FCA5A5]" style={{ lineHeight: 18 }}>
                Never share your PIN, OTP or card CVV. Apex Bank representatives will never ask for your confidential security codes.
              </Text>
            </View>
          </View>

          {/* Select Category */}
          <Text className="text-xs font-bold text-[#CBD5E1] uppercase tracking-wider mb-2 px-1">
            Complaint Category
          </Text>
          <View className="gap-2 mb-4">
            {categories.map((c) => {
              const isSelected = selectedCategoryId === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setSelectedCategoryId(c.id)}
                  className={`flex-row items-center justify-between p-3.5 rounded-xl border ${
                    isSelected
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8]'
                      : 'bg-[#142036]/60 border-white/10'
                  }`}
                >
                  <View className="flex-1 pr-2">
                    <Text className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-[#CBD5E1]'}`}>
                      {c.name}
                    </Text>
                    <Text className="text-[10px] text-[#94A3B8] mt-0.5">
                      Resolution SLA: {c.slaBusinessDays} business days
                    </Text>
                  </View>
                  {isSelected && (
                    <View className="w-5 h-5 rounded-full bg-[#38BDF8] items-center justify-center">
                      <Check size={12} color="#090E17" strokeWidth={3} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* Subject Field */}
          <Text className="text-xs font-bold text-[#CBD5E1] uppercase tracking-wider mb-2 px-1">
            Subject
          </Text>
          <TextInput
            placeholder="Brief summary of the issue (e.g. Raast transfer pending)"
            placeholderTextColor="#64748B"
            value={subject}
            onChangeText={setSubject}
            maxLength={100}
            className="bg-[#142036] border border-white/15 rounded-xl px-4 py-3 text-xs text-white mb-4"
          />

          {/* Description Field */}
          <View className="flex-row items-center justify-between mb-2 px-1">
            <Text className="text-xs font-bold text-[#CBD5E1] uppercase tracking-wider">
              Description
            </Text>
            <Text className="text-[10px] text-[#64748B]">
              {description.length}/2000 chars (min 20)
            </Text>
          </View>
          <TextInput
            placeholder="Provide relevant details such as beneficiary bank, transaction reference, or ATM location..."
            placeholderTextColor="#64748B"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            maxLength={2000}
            className="bg-[#142036] border border-white/15 rounded-xl px-4 py-3 text-xs text-white mb-6 h-32"
          />

          {/* Submit CTA: NO ARROW ICONS */}
          <View className="mb-8">
            <GradientButton
              title="SUBMIT COMPLAINT"
              onPress={handleSubmit}
              loading={loading}
              height={52}
              borderRadius={16}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
