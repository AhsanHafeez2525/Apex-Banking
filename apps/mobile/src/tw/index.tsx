import React from 'react';
import {
  FlatList as RNFlatList,
  FlatListProps as RNFlatListProps,
  Image as RNImage,
  KeyboardAvoidingView as RNKeyboardAvoidingView,
  Pressable as RNPressable,
  SafeAreaView as RNSafeAreaView,
  ScrollView as RNScrollView,
  Text as RNText,
  TextInput as RNTextInput,
  TouchableOpacity as RNTouchableOpacity,
  View as RNView,
} from 'react-native';
import {
  useCssElement,
  useNativeVariable as useFunctionalVariable,
} from 'react-native-css';
import { Link as RouterLink } from 'expo-router';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Utility to merge Tailwind classes cleanly
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// CSS Variable hook
export const useCSSVariable =
  process.env.EXPO_OS !== 'web'
    ? useFunctionalVariable
    : (variable: string) => `var(${variable})`;

// CSS-enabled Link
export const Link = (
  props: React.ComponentProps<typeof RouterLink> & { className?: string },
) => {
  return useCssElement(RouterLink, props, { className: 'style' });
};

// CSS-enabled View
export type ViewProps = React.ComponentProps<typeof RNView> & {
  className?: string;
};
export const View = (props: ViewProps) => {
  return useCssElement(RNView as any, props, { className: 'style' });
};
View.displayName = 'CSS(View)';

// CSS-enabled Text
export type TextProps = React.ComponentProps<typeof RNText> & {
  className?: string;
};
export const Text = (props: TextProps) => {
  return useCssElement(RNText as any, props, { className: 'style' });
};
Text.displayName = 'CSS(Text)';

// CSS-enabled Pressable
export type PressableProps = React.ComponentProps<typeof RNPressable> & {
  className?: string;
};
export const Pressable = (props: PressableProps) => {
  return useCssElement(RNPressable as any, props, { className: 'style' });
};
Pressable.displayName = 'CSS(Pressable)';

// CSS-enabled ScrollView
export type ScrollViewProps = React.ComponentProps<typeof RNScrollView> & {
  className?: string;
  contentContainerClassName?: string;
};
export const ScrollView = (props: ScrollViewProps) => {
  return useCssElement(RNScrollView as any, props, {
    className: 'style',
    contentContainerClassName: 'contentContainerStyle',
  });
};
ScrollView.displayName = 'CSS(ScrollView)';

// CSS-enabled SafeAreaView
export type SafeAreaViewProps = React.ComponentProps<typeof RNSafeAreaView> & {
  className?: string;
};
export const SafeAreaView = (props: SafeAreaViewProps) => {
  return useCssElement(RNSafeAreaView as any, props, { className: 'style' });
};
SafeAreaView.displayName = 'CSS(SafeAreaView)';

// CSS-enabled TextInput
export type TextInputProps = React.ComponentProps<typeof RNTextInput> & {
  className?: string;
};
export const TextInput = (props: TextInputProps) => {
  return useCssElement(RNTextInput as any, props, { className: 'style' });
};
TextInput.displayName = 'CSS(TextInput)';

// CSS-enabled Image
export type ImageProps = React.ComponentProps<typeof RNImage> & {
  className?: string;
};
export const Image = (props: ImageProps) => {
  return useCssElement(RNImage as any, props, { className: 'style' });
};
Image.displayName = 'CSS(Image)';

// CSS-enabled TouchableOpacity
export type TouchableOpacityProps = React.ComponentProps<typeof RNTouchableOpacity> & {
  className?: string;
};
export const TouchableOpacity = (props: TouchableOpacityProps) => {
  return useCssElement(RNTouchableOpacity as any, props, { className: 'style' });
};
TouchableOpacity.displayName = 'CSS(TouchableOpacity)';

// CSS-enabled KeyboardAvoidingView
export type KeyboardAvoidingViewProps = React.ComponentProps<typeof RNKeyboardAvoidingView> & {
  className?: string;
};
export const KeyboardAvoidingView = (props: KeyboardAvoidingViewProps) => {
  return useCssElement(RNKeyboardAvoidingView as any, props, { className: 'style' });
};
KeyboardAvoidingView.displayName = 'CSS(KeyboardAvoidingView)';

// CSS-enabled FlatList
export type FlatListProps<T> = RNFlatListProps<T> & {
  className?: string;
  contentContainerClassName?: string;
};
export function FlatList<T>(props: FlatListProps<T>) {
  return useCssElement(RNFlatList as any, props, {
    className: 'style',
    contentContainerClassName: 'contentContainerStyle',
  });
}
FlatList.displayName = 'CSS(FlatList)';
