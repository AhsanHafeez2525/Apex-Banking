import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';
import { colors, radius, spacing, typography } from '@/theme';

interface ConsentCheckboxProps {
  checked: boolean;
  onToggle: (checked: boolean) => void;
  title: string;
  linkText?: string;
  linkUrl?: string;
  secondaryLinkText?: string;
  secondaryLinkUrl?: string;
  partnerBankName?: string;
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

  return (
    <Pressable
      onPress={() => onToggle(!checked)}
      style={styles.container}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={`${title} ${linkText ?? ''}`}
      hitSlop={4}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked && <Check size={12} color="#090E17" strokeWidth={3.5} />}
      </View>

      <View style={styles.textContainer}>
        <Text style={styles.text}>
          {title.replace('{PartnerBank}', partnerBankName)}{' '}
          {linkText && (
            <Text
              style={styles.link}
              onPress={() => handleOpenLink(linkUrl)}
              accessibilityRole="link"
            >
              {linkText}
            </Text>
          )}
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
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    minHeight: 44, // WCAG Touch target
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: radius.xs,
    borderWidth: 1.5,
    borderColor: colors.textSecondary,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: colors.accentCyan,
    borderColor: colors.accentCyan,
  },
  textContainer: {
    flex: 1,
  },
  text: {
    ...typography.subhead,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  link: {
    color: colors.accentCyan,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
