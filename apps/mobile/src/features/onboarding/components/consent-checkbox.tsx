import React from 'react';
import { View, Text, Pressable } from '@/tw';
import { Check } from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';

interface ConsentCheckboxProps {
  checked: boolean;
  onToggle: (checked: boolean) => void;
  title?: string;
  linkText?: string;
  linkUrl?: string;
  secondaryLinkText?: string;
  secondaryLinkUrl?: string;
  partnerBankName?: string;
  children?: React.ReactNode;
}

export function ConsentCheckbox({
  checked,
  onToggle,
  title,
  linkText,
  linkUrl,
  secondaryLinkText,
  secondaryLinkUrl,
  partnerBankName = '[Partner Bank Ltd]',
  children,
}: ConsentCheckboxProps) {
  const handleOpenLink = async (url?: string) => {
    if (url) {
      try {
        await WebBrowser.openBrowserAsync(url);
      } catch {
        // Fallback or ignore in dev
      }
    }
  };

  const renderContent = () => {
    if (children) {
      return children;
    }

    if (linkText) {
      return (
        <Text className="text-[13.5px] text-slate-400 leading-[19px]">
          {title}{' '}
          <Text
            className="text-[#38BDF8] font-bold underline"
            onPress={() => handleOpenLink(linkUrl)}
            accessibilityRole="link"
          >
            {linkText}
          </Text>
          {secondaryLinkText && (
            <>
              {' & '}
              <Text
                className="text-[#38BDF8] font-bold underline"
                onPress={() => handleOpenLink(secondaryLinkUrl)}
                accessibilityRole="link"
              >
                {secondaryLinkText}
              </Text>
            </>
          )}
          .
        </Text>
      );
    }

    // Handled for template with {PartnerBank}
    if (title?.includes('{PartnerBank}')) {
      const parts = title.split('{PartnerBank}');
      return (
        <Text className="text-[13.5px] text-slate-400 leading-[19px]">
          {parts[0]}
          <Text className="text-white font-bold">{partnerBankName}</Text>
          {parts[1]}.
        </Text>
      );
    }

    return <Text className="text-[13.5px] text-slate-400 leading-[19px]">{title}</Text>;
  };

  return (
    <Pressable
      onPress={() => onToggle(!checked)}
      className="flex-row items-start gap-2.5 py-0.5 active:opacity-85"
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      hitSlop={4}
    >
      <View
        className={`w-5 h-5 rounded-[5px] border-[1.5px] items-center justify-center mt-0.5 shrink-0 ${
          checked
            ? 'bg-[#38BDF8] border-[#38BDF8]'
            : 'border-slate-400/40 bg-transparent'
        }`}
      >
        {checked && <Check size={13} color="#090E17" strokeWidth={3.5} />}
      </View>

      <View className="flex-1">{renderContent()}</View>
    </Pressable>
  );
}
