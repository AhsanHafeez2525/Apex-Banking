import { TextStyle } from 'react-native';

export const typography = {
  display: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  } as TextStyle,
  title1: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  } as TextStyle,
  title2: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  } as TextStyle,
  headline: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  } as TextStyle,
  body: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '400',
  } as TextStyle,
  callout: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  } as TextStyle,
  subhead: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  } as TextStyle,
  footnote: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '400',
  } as TextStyle,
  caption: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  } as TextStyle,
  tnum: {
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.02,
  } as TextStyle,
} as const;

export type TypographyToken = keyof typeof typography;
