import React from 'react';
import { View, Text } from '@/tw';

interface ComplaintStatusPillProps {
  status: 'submitted' | 'in_progress' | 'awaiting_customer' | 'resolved' | 'reopened' | 'closed';
}

export const ComplaintStatusPill: React.FC<ComplaintStatusPillProps> = ({ status }) => {
  const getStyle = () => {
    switch (status) {
      case 'submitted':
        return {
          label: 'SUBMITTED',
          bg: 'bg-[#F59E0B]/15',
          border: 'border-[#F59E0B]/30',
          text: 'text-[#F59E0B]',
        };
      case 'in_progress':
        return {
          label: 'IN REVIEW',
          bg: 'bg-[#38BDF8]/15',
          border: 'border-[#38BDF8]/30',
          text: 'text-[#38BDF8]',
        };
      case 'awaiting_customer':
        return {
          label: 'ACTION REQUIRED',
          bg: 'bg-[#EC4899]/15',
          border: 'border-[#EC4899]/30',
          text: 'text-[#EC4899]',
        };
      case 'resolved':
        return {
          label: 'RESOLVED',
          bg: 'bg-[#10B981]/15',
          border: 'border-[#10B981]/30',
          text: 'text-[#10B981]',
        };
      case 'reopened':
        return {
          label: 'REOPENED',
          bg: 'bg-[#F59E0B]/15',
          border: 'border-[#F59E0B]/30',
          text: 'text-[#F59E0B]',
        };
      default:
        return {
          label: 'CLOSED',
          bg: 'bg-white/10',
          border: 'border-white/15',
          text: 'text-[#94A3B8]',
        };
    }
  };

  const { label, bg, border, text } = getStyle();

  return (
    <View className={`px-2 py-0.5 rounded-full border ${bg} ${border}`}>
      <Text className={`text-[9px] font-black uppercase tracking-wider ${text}`}>
        {label}
      </Text>
    </View>
  );
};
