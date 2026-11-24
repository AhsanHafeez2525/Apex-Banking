import React from 'react';
import { View, Text } from '@/tw';
import { AlertTriangle, Info } from 'lucide-react-native';

interface MismatchWarningProps {
  nameMatch: 'match' | 'partial' | 'mismatch' | 'not_checked';
  expectedName?: string;
  actualTitle?: string;
}

export const MismatchWarning: React.FC<MismatchWarningProps> = ({
  nameMatch,
  expectedName,
  actualTitle,
}) => {
  if (nameMatch === 'match' || nameMatch === 'not_checked') {
    return null;
  }

  const isMismatch = nameMatch === 'mismatch';

  return (
    <View
      className={`p-3.5 mb-3 rounded-xl border flex-row items-start ${
        isMismatch
          ? 'bg-amber-500/10 border-amber-500/30'
          : 'bg-sky-500/10 border-sky-500/30'
      }`}
    >
      <View className="mr-2.5 mt-0.5">
        {isMismatch ? (
          <AlertTriangle size={16} color="#F59E0B" strokeWidth={2.2} />
        ) : (
          <Info size={16} color="#38BDF8" strokeWidth={2.2} />
        )}
      </View>
      <View className="flex-1">
        <Text
          className={`font-semibold text-xs ${
            isMismatch ? 'text-[#F59E0B]' : 'text-[#38BDF8]'
          }`}
        >
          {isMismatch ? 'Name Mismatch Warning' : 'Partial Name Match'}
        </Text>
        <Text className="text-slate-300 text-xs mt-1 leading-4">
          {isMismatch
            ? `The verified account title doesn't match "${expectedName}". Please double check before transferring.`
            : `Account title "${actualTitle}" partially matches expected name "${expectedName}".`}
        </Text>
      </View>
    </View>
  );
};
