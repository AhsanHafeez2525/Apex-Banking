import React from 'react';
import { View, Text } from '@/tw';

interface StepBadgeProps {
  step: number | string;
  totalSteps?: number;
  label?: string;
  variant?: 'primary' | 'gold' | 'warning';
}

export function StepBadge({ step, totalSteps = 5, label, variant = 'primary' }: StepBadgeProps) {
  const displayText = label
    ? `STEP ${step} OF ${totalSteps} · ${label.toUpperCase()}`
    : `STEP ${step} OF ${totalSteps}`;

  let badgeClasses = 'px-3 py-1 rounded-full border self-start bg-[#0284C7]/[0.12] border-[#38BDF8]/35';
  let textClasses = 'text-[11px] font-bold tracking-[0.8px] text-[#38BDF8]';

  if (variant === 'gold') {
    badgeClasses = 'px-3 py-1 rounded-full border self-start bg-[#F59E0B]/15 border-[#F59E0B]/40';
    textClasses = 'text-[11px] font-bold tracking-[0.8px] text-[#F59E0B]';
  } else if (variant === 'warning') {
    badgeClasses = 'px-3 py-1 rounded-full border self-start bg-[#FBBF24]/15 border-[#FBBF24]/40';
    textClasses = 'text-[11px] font-bold tracking-[0.8px] text-[#FBBF24]';
  }

  return (
    <View
      className={badgeClasses}
      accessibilityRole="text"
      accessibilityLabel={label ? `Step ${step} of ${totalSteps}, ${label}` : `Step ${step} of ${totalSteps}`}
    >
      <Text className={textClasses}>{displayText}</Text>
    </View>
  );
}
