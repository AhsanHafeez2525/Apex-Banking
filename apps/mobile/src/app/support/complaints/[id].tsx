import React, { useState, useEffect } from 'react';
import { ScrollView, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { View, Text, Pressable } from '@/tw';
import {
  ArrowLeft,
  Clock,
  Send,
  RotateCcw,
  User,
  ShieldCheck,
  Building,
} from 'lucide-react-native';
import {
  supportApi,
  Complaint,
  ComplaintStatusPill,
} from '@/features/support';

export default function ComplaintDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const loadComplaint = () => {
    if (!id) return;
    supportApi.getComplaintById(id).then(setComplaint).catch(() => {});
  };

  useEffect(() => {
    loadComplaint();
  }, [id]);

  const handleSendReply = async () => {
    if (!replyText.trim() || !id) return;
    setIsSending(true);
    try {
      const updated = await supportApi.replyComplaint(id, replyText.trim());
      setComplaint(updated);
      setReplyText('');
    } catch (err: any) {
      Alert.alert('Reply Error', err.message || 'Could not send reply');
    } finally {
      setIsSending(false);
    }
  };

  const handleReopen = async () => {
    if (!id) return;
    try {
      const updated = await supportApi.reopenComplaint(id);
      setComplaint(updated);
      Alert.alert('Reopened', 'Your complaint has been reopened for further investigation.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not reopen complaint');
    }
  };

  if (!complaint) {
    return (
      <View className="flex-1 bg-[#080D1A] items-center justify-center">
        <ActivityIndicator size="large" color="#F59E0B" />
      </View>
    );
  }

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
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <Text className="text-lg font-black text-white font-mono">
              {complaint.ticketNo}
            </Text>
            <ComplaintStatusPill status={complaint.status} />
          </View>
          <Text className="text-xs text-[#94A3B8]">
            {complaint.categoryName}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          {/* Overview Info Card */}
          <View className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-4">
            <Text className="text-sm font-bold text-white mb-2">
              {complaint.subject}
            </Text>
            <Text className="text-xs text-[#CBD5E1] mb-3" style={{ lineHeight: 18 }}>
              {complaint.description}
            </Text>

            <View className="flex-row items-center justify-between pt-2 border-t border-white/5">
              <View className="flex-row items-center gap-1.5">
                <Clock size={12} color="#94A3B8" />
                <Text className="text-[10px] text-[#94A3B8]">
                  SLA Target: {new Date(complaint.slaDueAt).toLocaleDateString('en-GB')}
                </Text>
              </View>

              {complaint.status === 'resolved' && (
                <Pressable
                  onPress={handleReopen}
                  className="flex-row items-center gap-1 bg-[#F59E0B]/15 border border-[#F59E0B]/30 px-2 py-0.5 rounded-full"
                >
                  <RotateCcw size={11} color="#F59E0B" />
                  <Text className="text-[10px] font-bold text-[#F59E0B]">
                    Reopen Ticket
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Timeline Events Header */}
          <Text className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider mb-3 px-1">
            Status Timeline & Staff Notes
          </Text>

          {/* Events List */}
          <View className="gap-3 mb-6">
            {complaint.events.map((ev) => {
              const isStaff = ev.actorType === 'staff';
              return (
                <View
                  key={ev.id}
                  className={`p-3.5 rounded-2xl border ${
                    isStaff
                      ? 'bg-[#38BDF8]/10 border-[#38BDF8]/30 ml-4'
                      : 'bg-[#142036]/50 border-white/10 mr-4'
                  }`}
                >
                  <View className="flex-row items-center justify-between mb-1">
                    <View className="flex-row items-center gap-1.5">
                      {isStaff ? (
                        <Building size={13} color="#38BDF8" />
                      ) : (
                        <User size={13} color="#94A3B8" />
                      )}
                      <Text
                        className={`text-[11px] font-bold ${
                          isStaff ? 'text-[#38BDF8]' : 'text-white'
                        }`}
                      >
                        {isStaff ? 'Apex Support Team' : 'You (Customer)'}
                      </Text>
                    </View>

                    <Text className="text-[10px] text-[#64748B]">
                      {new Date(ev.at).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>

                  <Text className="text-xs text-[#CBD5E1]" style={{ lineHeight: 18 }}>
                    {ev.body}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>

        {/* Reply Box (Customer Message) */}
        {complaint.status !== 'closed' && (
          <View className="p-3 bg-[#0D1526] border-t border-white/10 flex-row items-center gap-2">
            <TextInput
              placeholder="Type your message or additional details..."
              placeholderTextColor="#64748B"
              value={replyText}
              onChangeText={setReplyText}
              className="flex-1 bg-[#142036] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
            />
            <Pressable
              onPress={handleSendReply}
              disabled={isSending || !replyText.trim()}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              className="w-10 h-10 rounded-xl bg-[#38BDF8] items-center justify-center active:opacity-75"
            >
              <Send size={16} color="#090E17" />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
