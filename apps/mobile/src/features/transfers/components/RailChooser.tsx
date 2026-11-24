import React from 'react';
import { View, Text, Pressable } from '@/tw';
import { Zap, Landmark, ArrowLeftRight, Building } from 'lucide-react-native';

interface RailChooserProps {
  selectedRail: string;
  onSelectRail: (rail: string) => void;
}

export const RailChooser: React.FC<RailChooserProps> = ({
  selectedRail,
  onSelectRail,
}) => {
  const rails = [
    { id: 'all', label: 'All Payees', icon: Building },
    { id: 'raast', label: 'Raast', icon: Zap },
    { id: 'ibft', label: '1LINK IBFT', icon: Landmark },
    { id: 'intra', label: 'Apex Intra', icon: ArrowLeftRight },
  ];

  return (
    <View className="flex-row p-1 bg-[rgba(20,32,54,0.85)] rounded-2xl border border-white/10 mb-4">
      {rails.map((r) => {
        const isSelected = selectedRail === r.id;
        const Icon = r.icon;
        return (
          <Pressable
            key={r.id}
            onPress={() => onSelectRail(r.id)}
            className={`flex-1 py-2.5 items-center justify-center rounded-xl ${
              isSelected ? 'bg-[#38BDF8] shadow-sm' : 'bg-transparent'
            }`}
          >
            <Icon
              size={14}
              color={isSelected ? '#090E17' : '#94A3B8'}
              strokeWidth={isSelected ? 2.5 : 2}
            />
            <Text
              className={`text-[11px] font-bold mt-1 ${
                isSelected ? 'text-slate-950 font-extrabold' : 'text-slate-400'
              }`}
            >
              {r.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
