import React, { useState } from 'react';
import { View, Text, Pressable } from '@/tw';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react-native';
import { FaqItem } from '../types';

interface FaqAccordionProps {
  faq: FaqItem;
}

export const FaqAccordion: React.FC<FaqAccordionProps> = ({ faq }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <View className="bg-[#142036]/70 border border-white/10 rounded-2xl mb-3 overflow-hidden shadow-sm">
      <Pressable
        onPress={() => setIsOpen(!isOpen)}
        accessibilityRole="button"
        accessibilityLabel={`FAQ: ${faq.question}`}
        className="p-4 flex-row items-center justify-between active:bg-white/5"
      >
        <View className="flex-row items-center gap-2.5 flex-1 pr-3">
          <HelpCircle size={17} color="#38BDF8" className="mt-0.5" />
          <Text className="text-xs font-bold text-white flex-1 leading-5">
            {faq.question}
          </Text>
        </View>

        <View className="w-7 h-7 rounded-full bg-white/5 items-center justify-center">
          {isOpen ? (
            <ChevronUp size={15} color="#94A3B8" />
          ) : (
            <ChevronDown size={15} color="#94A3B8" />
          )}
        </View>
      </Pressable>

      {isOpen && (
        <View className="px-4 pb-4 pt-1 border-t border-white/5">
          <Text className="text-xs text-[#CBD5E1]" style={{ lineHeight: 18 }}>
            {faq.answerMd.replace(/\*\*(.*?)\*\*/g, '$1')}
          </Text>
        </View>
      )}
    </View>
  );
};
