import React from 'react';
import { Linking } from 'react-native';
import { View, Text, Pressable } from '@/tw';
import {
  MapPin,
  Clock,
  Phone,
  Navigation,
  Building,
  CreditCard,
} from 'lucide-react-native';
import { Branch } from '../types';

interface BranchCardProps {
  branch: Branch;
}

export const BranchCard: React.FC<BranchCardProps> = ({ branch }) => {
  const isAtm = branch.type === 'atm';

  const handleDirections = () => {
    const { lat, lng } = branch.location;
    const url = `https://maps.apple.com/?q=${lat},${lng}`;
    Linking.openURL(url).catch(() => {});
  };

  const handleCall = () => {
    Linking.openURL('tel:021111222333').catch(() => {});
  };

  return (
    <View className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-3 shadow-md">
      {/* Header Row */}
      <View className="flex-row items-start justify-between mb-2">
        <View className="flex-row items-center gap-2.5 flex-1 pr-2">
          <View
            className={`w-9 h-9 rounded-xl items-center justify-center border ${
              isAtm
                ? 'bg-[#38BDF8]/15 border-[#38BDF8]/30'
                : 'bg-[#F59E0B]/15 border-[#F59E0B]/30'
            }`}
          >
            {isAtm ? (
              <CreditCard size={17} color="#38BDF8" />
            ) : (
              <Building size={17} color="#F59E0B" />
            )}
          </View>

          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="text-xs font-bold text-white tracking-tight">
                {branch.name}
              </Text>
              <View
                className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                  isAtm ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                }`}
              >
                <Text
                  className={`text-[8px] font-extrabold uppercase ${
                    isAtm ? 'text-[#38BDF8]' : 'text-[#F59E0B]'
                  }`}
                >
                  {isAtm ? 'ATM' : 'BRANCH'}
                </Text>
              </View>
            </View>

            <Text className="text-[11px] text-[#94A3B8] mt-0.5" numberOfLines={1}>
              {branch.address}, {branch.city}
            </Text>
          </View>
        </View>

        {/* Distance Badge */}
        {branch.distanceKm && (
          <View className="bg-white/10 border border-white/10 px-2 py-0.5 rounded-full items-center">
            <Text className="text-[10px] font-mono font-bold text-[#38BDF8]">
              {branch.distanceKm} km
            </Text>
          </View>
        )}
      </View>

      {/* Opening Hours & 24/7 status */}
      <View className="flex-row items-center gap-1.5 mb-3 pt-2 border-t border-white/5">
        <Clock size={12} color="#94A3B8" />
        <Text className="text-[11px] text-[#CBD5E1]">
          {branch.openingHours}
        </Text>
        {branch.is24x7 && (
          <View className="ml-1 bg-[#10B981]/15 px-1.5 py-0.2 rounded">
            <Text className="text-[8px] font-bold text-[#10B981]">
              24/7
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons: Directions & Call */}
      <View className="flex-row gap-2">
        <Pressable
          onPress={handleDirections}
          accessibilityRole="button"
          accessibilityLabel={`Get directions to ${branch.name}`}
          className="flex-1 py-2 rounded-xl bg-white/10 border border-white/15 flex-row items-center justify-center gap-1.5 active:bg-white/20"
        >
          <Navigation size={13} color="#38BDF8" />
          <Text className="text-xs font-bold text-white">
            Directions
          </Text>
        </Pressable>

        <Pressable
          onPress={handleCall}
          accessibilityRole="button"
          accessibilityLabel={`Call branch ${branch.name}`}
          className="py-2 px-3.5 rounded-xl bg-white/5 border border-white/10 flex-row items-center justify-center gap-1.5 active:bg-white/15"
        >
          <Phone size={13} color="#94A3B8" />
          <Text className="text-xs font-bold text-[#94A3B8]">
            Call
          </Text>
        </Pressable>
      </View>
    </View>
  );
};
