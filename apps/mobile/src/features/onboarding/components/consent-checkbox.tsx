import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';
import { colors, radius, spacing } from '@/theme';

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
        <Text style={styles.text}>
          {title}{' '}
          <Text
            style={styles.link}
            onPress={() => handleOpenLink(linkUrl)}
            accessibilityRole="link"
          >
            {linkText}
          </Text>
          {secondaryLinkText && (
            <>
              {' & '}
              <Text
                style={styles.link}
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
        <Text style={styles.text}>
          {parts[0]}
          <Text style={styles.partnerBank}>{partnerBankName}</Text>
          {parts[1]}.
        </Text>
      );
    }

    return <Text style={styles.text}>{title}</Text>;
  };

  return (
    <Pressable
      onPress={() => onToggle(!checked)}
      style={styles.container}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      hitSlop={4}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked && <Check size={12} color="#090E17" strokeWidth={3.5} />}
      </View>

      <View style={styles.textContainer}>{renderContent()}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 4,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: 'rgba(148, 163, 184, 0.4)',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: '#38BDF8',
    borderColor: '#38BDF8',
  },
  textContainer: {
    flex: 1,
  },
  text: {
    fontSize: 12.5,
    color: '#94A3B8',
    lineHeight: 18,
  },
  partnerBank: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  link: {
    color: '#38BDF8',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
