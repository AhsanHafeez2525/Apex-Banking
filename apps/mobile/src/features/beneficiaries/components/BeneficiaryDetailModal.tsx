import React, { useState } from 'react';
import { Modal, ActivityIndicator, Alert } from 'react-native';
import { View, Text, TextInput, Pressable, ScrollView } from '@/tw';
import {
  X,
  Send,
  Edit2,
  Trash2,
  Clock,
  ShieldCheck,
  Check,
  AlertTriangle,
} from 'lucide-react-native';
import { Beneficiary } from '../types';
import { beneficiariesApi } from '../api/beneficiaries-api';

interface BeneficiaryDetailModalProps {
  beneficiary: Beneficiary | null;
  visible: boolean;
  onClose: () => void;
  onSendMoney: (beneficiary: Beneficiary) => void;
  onUpdated: (updated: Beneficiary) => void;
  onDeleted: (id: string) => void;
}

export const BeneficiaryDetailModal: React.FC<BeneficiaryDetailModalProps> = ({
  beneficiary,
  visible,
  onClose,
  onSendMoney,
  onUpdated,
  onDeleted,
}) => {
  if (!beneficiary) return null;

  const [isEditing, setIsEditing] = useState(false);
  const [newNickname, setNewNickname] = useState(beneficiary.nickname);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isCooling = beneficiary.status === 'cooling';

  const handleUpdate = async () => {
    if (!newNickname.trim()) return;
    setUpdating(true);
    try {
      const res = await beneficiariesApi.updateNickname(beneficiary.id, newNickname.trim());
      setIsEditing(false);
      onUpdated(res);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update nickname');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await beneficiariesApi.deleteBeneficiary(beneficiary.id);
      setConfirmDelete(false);
      onDeleted(beneficiary.id);
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to delete beneficiary');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/70">
        <View className="h-[75%] bg-[#080D1A] rounded-t-3xl border-t border-white/10 p-5">
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-white/10">
            <View>
              <Text className="text-white font-bold text-lg">Payee Details</Text>
              <Text className="text-slate-400 text-xs">Manage destination information</Text>
            </View>
            <Pressable
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-white/10 items-center justify-center active:opacity-75"
            >
              <X size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          <ScrollView className="flex-1 mt-4" showsVerticalScrollIndicator={false}>
            {/* Title / Avatar Card */}
            <View className="p-4 rounded-2xl bg-[rgba(20,32,54,0.70)] border border-white/10 mb-4 items-center">
              <View className="w-14 h-14 rounded-full bg-[#0284C7] items-center justify-center mb-2.5 border-2 border-sky-400/40">
                <Text className="text-white font-black text-lg">
                  {beneficiary.title.slice(0, 2).toUpperCase()}
                </Text>
              </View>

              <Text className="text-white font-extrabold text-base text-center">
                {beneficiary.title}
              </Text>
              <Text className="text-[#38BDF8] text-xs font-semibold mt-0.5">
                {beneficiary.bankName || 'Interbank'} · {beneficiary.rail.toUpperCase()}
              </Text>
            </View>

            {/* Cooling-off Notice Banner if active */}
            {isCooling && (
              <View className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 mb-4 flex-row items-start">
                <Clock size={16} color="#F59E0B" className="mt-0.5 mr-2" />
                <View className="flex-1 ml-1">
                  <Text className="text-[#F59E0B] font-bold text-xs">Cooling-Off In Effect</Text>
                  <Text className="text-slate-300 text-xs mt-0.5 leading-4">
                    Transfer limit is capped at{' '}
                    <Text className="text-white font-bold">
                      Rs {beneficiary.coolingLimit?.amount || '25,000'}
                    </Text>{' '}
                    until full limit activates.
                  </Text>
                </View>
              </View>
            )}

            {/* Information Rows */}
            <View className="p-4 rounded-2xl bg-[rgba(20,32,54,0.70)] border border-white/10 mb-5">
              {/* Nickname Row */}
              <View className="flex-row items-center justify-between py-2 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Nickname</Text>
                {isEditing ? (
                  <View className="flex-row items-center flex-1 justify-end ml-4">
                    <TextInput
                      value={newNickname}
                      onChangeText={setNewNickname}
                      className="bg-black/40 border border-white/20 rounded px-2 py-1 text-white text-xs flex-1 max-w-[150px]"
                    />
                    <Pressable
                      onPress={handleUpdate}
                      disabled={updating}
                      className="ml-2 w-7 h-7 rounded bg-[#10B981] items-center justify-center"
                    >
                      {updating ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Check size={14} color="#FFFFFF" />
                      )}
                    </Pressable>
                  </View>
                ) : (
                  <View className="flex-row items-center">
                    <Text className="text-white font-semibold text-xs mr-2">
                      {beneficiary.nickname}
                    </Text>
                    <Pressable onPress={() => setIsEditing(true)}>
                      <Edit2 size={13} color="#38BDF8" />
                    </Pressable>
                  </View>
                )}
              </View>

              {/* Account Identifier Row */}
              <View className="flex-row items-center justify-between py-2.5 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Account / ID</Text>
                <Text className="text-white font-semibold text-xs font-mono">
                  {beneficiary.maskedAccount}
                </Text>
              </View>

              {/* Bank Row */}
              <View className="flex-row items-center justify-between py-2.5 border-b border-white/5">
                <Text className="text-slate-400 text-xs">Bank</Text>
                <Text className="text-white font-semibold text-xs">
                  {beneficiary.bankName || 'Partner Network'}
                </Text>
              </View>

              {/* SBP Status */}
              <View className="flex-row items-center justify-between py-2.5">
                <Text className="text-slate-400 text-xs">Directory Status</Text>
                <View className="flex-row items-center">
                  <ShieldCheck size={12} color="#10B981" />
                  <Text className="text-[#10B981] text-xs font-semibold ml-1">Verified</Text>
                </View>
              </View>
            </View>

            {/* Actions */}
            <Pressable
              onPress={() => {
                onClose();
                onSendMoney(beneficiary);
              }}
              className="h-12 rounded-xl bg-[#0284C7] flex-row items-center justify-center mb-3 active:opacity-80"
            >
              <Send size={16} color="#FFFFFF" />
              <Text className="text-white font-bold text-sm ml-2">Send Money</Text>
            </Pressable>

            {/* Delete Payee Section */}
            {confirmDelete ? (
              <View className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 mb-4">
                <Text className="text-[#EF4444] font-bold text-xs mb-1">
                  Remove {beneficiary.nickname}?
                </Text>
                <Text className="text-slate-300 text-xs mb-3">
                  You can always add them again later. Pending transfers will not be affected.
                </Text>
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={handleDelete}
                    disabled={deleting}
                    className="flex-1 h-9 rounded-lg bg-[#EF4444] items-center justify-center"
                  >
                    {deleting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text className="text-white font-bold text-xs">Confirm Remove</Text>
                    )}
                  </Pressable>
                  <Pressable
                    onPress={() => setConfirmDelete(false)}
                    className="flex-1 h-9 rounded-lg bg-white/10 items-center justify-center"
                  >
                    <Text className="text-slate-300 font-semibold text-xs">Cancel</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => setConfirmDelete(true)}
                className="h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 flex-row items-center justify-center mb-6 active:opacity-80"
              >
                <Trash2 size={15} color="#EF4444" />
                <Text className="text-[#EF4444] font-semibold text-xs ml-2">Delete Payee</Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
