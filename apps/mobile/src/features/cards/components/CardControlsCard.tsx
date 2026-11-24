import React from 'react';
import { Switch } from 'react-native';
import { View, Text } from '@/tw';
import { Lock, ShoppingCart, Globe } from 'lucide-react-native';
import { DebitCard } from '../types';

interface CardControlsCardProps {
  card: DebitCard;
  onToggleFreeze: () => void;
  onToggleEcommerce: (value: boolean) => void;
  onToggleInternational: (value: boolean) => void;
  disabled?: boolean;
}

export const CardControlsCard: React.FC<CardControlsCardProps> = ({
  card,
  onToggleFreeze,
  onToggleEcommerce,
  onToggleInternational,
  disabled = false,
}) => {
  const isFrozen = card.status === 'frozen';
  const isBlocked = card.status === 'blocked_lost';
  const allDisabled = disabled || isBlocked;

  return (
    <View className="bg-[#142036]/70 border border-white/10 rounded-2xl p-4 mb-4 shadow-lg">
      <Text className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider mb-3">
        CARD SECURITY & CONTROLS
      </Text>

      {/* Instant Card Freeze Switch Row (Screen 13) */}
      <View className="flex-row items-center justify-between py-2 border-b border-white/10">
        <View className="flex-row items-center gap-3 flex-1 pr-3">
          <View
            className={`w-9 h-9 rounded-full items-center justify-center border ${
              isFrozen
                ? 'bg-[#38BDF8]/15 border-[#38BDF8]/30'
                : 'bg-[#F59E0B]/15 border-[#F59E0B]/30'
            }`}
          >
            <Lock size={18} color={isFrozen ? '#38BDF8' : '#F59E0B'} />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-bold text-white mb-0.5">
              Instant Card Freeze
            </Text>
            <Text className="text-xs text-[#94A3B8]">
              {isFrozen
                ? 'Card is frozen. Tap to unfreeze.'
                : 'Biometric required to unfreeze (TC-CRD-02)'}
            </Text>
          </View>
        </View>

        <Switch
          value={isFrozen}
          onValueChange={onToggleFreeze}
          disabled={allDisabled}
          trackColor={{ false: '#1E293B', true: '#38BDF8' }}
          thumbColor={isFrozen ? '#FFFFFF' : '#94A3B8'}
        />
      </View>

      {/* E-Commerce & 3DS Switch Row (Screen 13) */}
      <View className="flex-row items-center justify-between py-2.5 border-b border-white/10">
        <View className="flex-row items-center gap-3 flex-1 pr-3">
          <View className="w-9 h-9 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/30 items-center justify-center">
            <ShoppingCart size={18} color="#38BDF8" />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-bold text-white mb-0.5">
              E-Commerce & 3DS
            </Text>
            <Text className="text-xs text-[#94A3B8]">
              Online card transactions
            </Text>
          </View>
        </View>

        <Switch
          value={card.controls.ecommerce}
          onValueChange={onToggleEcommerce}
          disabled={allDisabled || isFrozen}
          trackColor={{ false: '#1E293B', true: '#10B981' }}
          thumbColor={card.controls.ecommerce ? '#FFFFFF' : '#94A3B8'}
        />
      </View>

      {/* International Payments Switch Row (Screen 13 / CRD-4) */}
      <View className="flex-row items-center justify-between pt-2.5">
        <View className="flex-row items-center gap-3 flex-1 pr-3">
          <View className="w-9 h-9 rounded-full bg-[#A855F7]/15 border border-[#A855F7]/30 items-center justify-center">
            <Globe size={18} color="#A855F7" />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-bold text-white mb-0.5">
              International Payments
            </Text>
            <Text className="text-xs text-[#94A3B8]">
              In-store & online foreign transactions
            </Text>
          </View>
        </View>

        <Switch
          value={card.controls.international}
          onValueChange={onToggleInternational}
          disabled={allDisabled || isFrozen}
          trackColor={{ false: '#1E293B', true: '#10B981' }}
          thumbColor={card.controls.international ? '#FFFFFF' : '#94A3B8'}
        />
      </View>
    </View>
  );
};
