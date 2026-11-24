import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Animated,
  PanResponder,
  Platform,
} from 'react-native';
import { View, Text, Pressable } from '@/tw';
import {
  Snowflake,
  ShieldAlert,
  Sparkles,
  Rotate3D,
  RotateCw,
  Wifi,
  Lock,
} from 'lucide-react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
  Path,
  Line,
} from 'react-native-svg';
import { DebitCard } from '../types';

interface DebitCardVisualProps {
  card: DebitCard;
  onFlip?: (isFlipped: boolean) => void;
}

export const DebitCardVisual: React.FC<DebitCardVisualProps> = ({
  card,
  onFlip,
}) => {
  const isFrozen = card.status === 'frozen';
  const isBlocked = card.status === 'blocked_lost';
  const formattedExpiry = `${String(card.expiryMonth).padStart(2, '0')}/${String(card.expiryYear).slice(-2)}`;

  // Flip State (0 = Front, 180 = Back)
  const [isFlipped, setIsFlipped] = useState(false);
  const flipAnim = useRef(new Animated.Value(0)).current;

  // 3D Tilt Gesture Physics
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const toggleFlip = () => {
    const nextFlipped = !isFlipped;
    setIsFlipped(nextFlipped);
    onFlip?.(nextFlipped);

    Animated.spring(flipAnim, {
      toValue: nextFlipped ? 180 : 0,
      friction: 8,
      tension: 18,
      useNativeDriver: true,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 3 || Math.abs(gestureState.dy) > 3;
      },
      onPanResponderGrant: () => {
        Animated.spring(scaleAnim, {
          toValue: 1.025,
          friction: 6,
          tension: 50,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderMove: (_, gestureState) => {
        pan.setValue({
          x: gestureState.dx,
          y: gestureState.dy,
        });
      },
      onPanResponderRelease: (_, gestureState) => {
        const dist = Math.hypot(gestureState.dx, gestureState.dy);

        // If tap with minimal movement (< 8px), trigger 3D flip!
        if (dist < 8) {
          toggleFlip();
        }

        // Spring smoothly back to resting position
        Animated.parallel([
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            friction: 7,
            tension: 35,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 7,
            tension: 40,
            useNativeDriver: true,
          }),
        ]).start();
      },
      onPanResponderTerminate: () => {
        Animated.parallel([
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            friction: 7,
            tension: 35,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 7,
            tension: 40,
            useNativeDriver: true,
          }),
        ]).start();
      },
    })
  ).current;

  // 3D Tilt Interpolations
  const rotateX = pan.y.interpolate({
    inputRange: [-100, 100],
    outputRange: ['16deg', '-16deg'],
    extrapolate: 'clamp',
  });

  const rotateY = pan.x.interpolate({
    inputRange: [-100, 100],
    outputRange: ['-16deg', '16deg'],
    extrapolate: 'clamp',
  });

  // 3D Flip Interpolations
  const frontRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });

  const backRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });

  const frontOpacity = flipAnim.interpolate({
    inputRange: [89, 90],
    outputRange: [1, 0],
  });

  const backOpacity = flipAnim.interpolate({
    inputRange: [89, 90],
    outputRange: [0, 1],
  });

  return (
    <View className="mb-4">
      {/* 3D Physical Card Wrapper with PanResponder */}
      <Animated.View
        {...panResponder.panHandlers}
        style={{
          height: 205,
          borderRadius: 20,
          transform: [
            { perspective: 1000 },
            { rotateX },
            { rotateY },
            { scale: scaleAnim },
          ],
          shadowColor: isFrozen ? '#38BDF8' : isBlocked ? '#EF4444' : '#000000',
          shadowOffset: { width: 0, height: 14 },
          shadowOpacity: isFrozen ? 0.35 : 0.6,
          shadowRadius: 24,
          elevation: 12,
        }}
        accessibilityRole="button"
        accessibilityLabel={`Titanium debit card ending ${card.last4}, status ${card.status}. Tap to flip card in 3D, or touch and drag to tilt.`}
      >
        {/* ========================================================================= */}
        {/* FRONT FACE (3D Animated) */}
        {/* ========================================================================= */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: 20,
              overflow: 'hidden',
              borderWidth: 1.5,
              borderColor: isBlocked
                ? 'rgba(239, 68, 68, 0.5)'
                : isFrozen
                ? 'rgba(56, 189, 248, 0.5)'
                : 'rgba(255, 255, 255, 0.18)',
              backfaceVisibility: 'hidden',
              transform: [{ rotateY: frontRotateY }],
              opacity: frontOpacity,
            },
          ]}
          pointerEvents={isFlipped ? 'none' : 'auto'}
        >
          {/* Metallic Background Gradients */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="titaniumNavyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#121D32" />
                  <Stop offset="45%" stopColor="#1A2B48" />
                  <Stop offset="75%" stopColor="#142138" />
                  <Stop offset="100%" stopColor="#0B1322" />
                </LinearGradient>
                <RadialGradient
                  id="specularAmberAura"
                  cx="85%"
                  cy="15%"
                  r="65%"
                  fx="85%"
                  fy="15%"
                >
                  <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.25" />
                  <Stop offset="40%" stopColor="#F59E0B" stopOpacity="0.08" />
                  <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#titaniumNavyGrad)" />
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#specularAmberAura)" />
            </Svg>
          </View>

          {/* Decorative Laser-Etched Curves */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none" className="opacity-20">
            <Svg width="100%" height="100%">
              <Path
                d="M -20 180 Q 120 40 280 200"
                stroke="#38BDF8"
                strokeWidth="1.5"
                fill="none"
              />
              <Path
                d="M 50 -30 Q 220 120 380 20"
                stroke="#F59E0B"
                strokeWidth="1.5"
                fill="none"
              />
            </Svg>
          </View>

          {/* Front Content */}
          <View className="flex-1 p-5 justify-between">
            {/* Top Header Row */}
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Text className="text-sm font-black tracking-widest text-white uppercase">
                  APEX TITANIUM
                </Text>
                {card.status === 'active' && (
                  <View className="flex-row items-center gap-1 bg-[#10B981]/15 border border-[#10B981]/30 px-2 py-0.5 rounded-full">
                    <View className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                    <Text className="text-[9px] font-bold text-[#10B981] uppercase tracking-wider">
                      ACTIVE
                    </Text>
                  </View>
                )}
              </View>

              <View className="flex-row items-center gap-2">
                <View className="rotate-90">
                  <Wifi size={16} color="#94A3B8" />
                </View>
                <View className="bg-[#38BDF8]/15 border border-[#38BDF8]/30 px-2.5 py-1 rounded">
                  <Text className="text-[10px] font-bold text-[#38BDF8] uppercase tracking-wider">
                    DEBIT · {card.network}
                  </Text>
                </View>
              </View>
            </View>

            {/* EMV Chip & Masked Card Number */}
            <View>
              {/* Gold EMV Chip */}
              <View className="w-11 h-8 rounded-md bg-[#D97706] mb-3 p-1 justify-between border border-[#F59E0B]/50 shadow">
                <View className="flex-row justify-between">
                  <View className="w-2.5 h-1.5 border-b border-r border-[#78350F]/40" />
                  <View className="w-2.5 h-1.5 border-b border-l border-[#78350F]/40" />
                </View>
                <View className="w-full h-[1px] bg-[#78350F]/40" />
                <View className="flex-row justify-between">
                  <View className="w-2.5 h-1.5 border-t border-r border-[#78350F]/40" />
                  <View className="w-2.5 h-1.5 border-t border-l border-[#78350F]/40" />
                </View>
              </View>

              {/* Masked Card Number */}
              <Text className="text-xl font-mono font-bold tracking-[3px] text-white">
                •••• •••• •••• {card.last4}
              </Text>
            </View>

            {/* Bottom Row: Cardholder & Expiry */}
            <View className="flex-row items-end justify-between pt-1 border-t border-white/10">
              <View>
                <Text className="text-[9px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-0.5">
                  CARDHOLDER
                </Text>
                <Text className="text-xs font-bold text-white uppercase tracking-wider">
                  {card.embossedName}
                </Text>
              </View>

              <View className="items-end">
                <Text className="text-[9px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-0.5">
                  EXPIRES
                </Text>
                <Text className="text-xs font-mono font-bold text-white tracking-wider">
                  {formattedExpiry}
                </Text>
              </View>
            </View>
          </View>

          {/* Frozen Overlay */}
          {isFrozen && (
            <View
              style={StyleSheet.absoluteFill}
              className="bg-[#090E17]/85 backdrop-blur-md items-center justify-center p-4"
            >
              <View className="w-14 h-14 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/40 items-center justify-center mb-2">
                <Snowflake size={28} color="#38BDF8" />
              </View>
              <Text className="text-base font-black text-[#38BDF8] uppercase tracking-wider mb-1">
                CARD FROZEN
              </Text>
              <Text className="text-xs text-[#94A3B8] text-center font-medium max-w-[240px]">
                All transactions and ATM withdrawals are blocked. You can unfreeze anytime.
              </Text>
            </View>
          )}

          {/* Blocked / Lost Overlay */}
          {isBlocked && (
            <View
              style={StyleSheet.absoluteFill}
              className="bg-[#090E17]/90 backdrop-blur-md items-center justify-center p-4"
            >
              <View className="w-14 h-14 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/40 items-center justify-center mb-2">
                <ShieldAlert size={28} color="#EF4444" />
              </View>
              <Text className="text-base font-black text-[#EF4444] uppercase tracking-wider mb-1">
                CARD PERMANENTLY BLOCKED
              </Text>
              <Text className="text-xs text-[#94A3B8] text-center font-medium max-w-[240px]">
                Reported lost or stolen. Replacement card is on its way.
              </Text>
            </View>
          )}
        </Animated.View>

        {/* ========================================================================= */}
        {/* BACK FACE (3D Animated) */}
        {/* ========================================================================= */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: 20,
              overflow: 'hidden',
              borderWidth: 1.5,
              borderColor: isBlocked
                ? 'rgba(239, 68, 68, 0.5)'
                : isFrozen
                ? 'rgba(56, 189, 248, 0.5)'
                : 'rgba(255, 255, 255, 0.18)',
              backfaceVisibility: 'hidden',
              transform: [{ rotateY: backRotateY }],
              opacity: backOpacity,
            },
          ]}
          pointerEvents={!isFlipped ? 'none' : 'auto'}
        >
          {/* Metallic Background Gradients */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="titaniumNavyBack" x1="100%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor="#121D32" />
                  <Stop offset="45%" stopColor="#172640" />
                  <Stop offset="80%" stopColor="#0F182A" />
                  <Stop offset="100%" stopColor="#080E18" />
                </LinearGradient>
                <RadialGradient
                  id="specularCyanAura"
                  cx="20%"
                  cy="80%"
                  r="60%"
                  fx="20%"
                  fy="80%"
                >
                  <Stop offset="0%" stopColor="#38BDF8" stopOpacity="0.18" />
                  <Stop offset="50%" stopColor="#38BDF8" stopOpacity="0.04" />
                  <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#titaniumNavyBack)" />
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#specularCyanAura)" />
            </Svg>
          </View>

          {/* Magnetic Stripe */}
          <View className="w-full h-10 bg-[#05080E] mt-4 border-y border-white/5" />

          {/* Back Content Area */}
          <View className="flex-1 p-4 justify-between">
            {/* Signature Strip & CVV Box Row */}
            <View className="mt-1 flex-row items-center gap-2">
              {/* Signature Strip */}
              <View className="flex-1 h-8 bg-[#E2E8F0] rounded-sm justify-center px-3 border border-white/40 overflow-hidden relative">
                {/* Security fine diagonal lines */}
                <View style={StyleSheet.absoluteFill} pointerEvents="none" className="opacity-15">
                  <Svg width="100%" height="100%">
                    <Line x1="0" y1="0" x2="100" y2="40" stroke="#000" strokeWidth="1" />
                    <Line x1="50" y1="0" x2="150" y2="40" stroke="#000" strokeWidth="1" />
                    <Line x1="100" y1="0" x2="200" y2="40" stroke="#000" strokeWidth="1" />
                  </Svg>
                </View>
                <Text
                  className="text-xs font-serif italic text-[#1E293B]"
                  style={{ fontFamily: Platform.OS === 'ios' ? 'Snell Roundhand' : 'serif' }}
                >
                  {card.embossedName}
                </Text>
              </View>

              {/* Masked CVV Box (Rule 6 compliant: masked only) */}
              <View className="bg-[#142036] border border-white/20 rounded px-2.5 py-1 items-center justify-center">
                <Text className="text-[8px] font-bold text-[#94A3B8] uppercase">
                  CVV
                </Text>
                <Text className="text-xs font-mono font-bold text-white tracking-widest">
                  •••
                </Text>
              </View>
            </View>

            {/* Regulatory and Security Explainer */}
            <View>
              <Text className="text-[8px] text-[#94A3B8] leading-tight">
                Authorized signature required. This card is property of Apex Bank Pakistan Ltd. Licensed by State Bank of Pakistan. Use is subject to customer agreement.
              </Text>
            </View>

            {/* Bottom Row: Holographic Brand, Contact & Helpline */}
            <View className="flex-row items-end justify-between pt-1 border-t border-white/10">
              <View>
                <Text className="text-[8px] font-bold text-[#38BDF8] uppercase tracking-wider">
                  24/7 HELPLINE
                </Text>
                <Text className="text-[10px] font-mono font-bold text-white">
                  021-111-222-333
                </Text>
              </View>

              <View className="items-end">
                <View className="bg-[#1E293B]/90 border border-[#F59E0B]/30 px-2 py-0.5 rounded">
                  <Text className="text-[9px] font-black text-[#F59E0B] tracking-wider uppercase">
                    1LINK · PAYPAK
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Frozen Overlay for Back */}
          {isFrozen && (
            <View
              style={StyleSheet.absoluteFill}
              className="bg-[#090E17]/85 backdrop-blur-md items-center justify-center p-4"
            >
              <Snowflake size={24} color="#38BDF8" className="mb-1" />
              <Text className="text-xs font-black text-[#38BDF8] uppercase tracking-wider">
                CARD FROZEN
              </Text>
            </View>
          )}

          {/* Blocked / Lost Overlay for Back */}
          {isBlocked && (
            <View
              style={StyleSheet.absoluteFill}
              className="bg-[#090E17]/90 backdrop-blur-md items-center justify-center p-4"
            >
              <ShieldAlert size={24} color="#EF4444" className="mb-1" />
              <Text className="text-xs font-black text-[#EF4444] uppercase tracking-wider">
                PERMANENTLY BLOCKED
              </Text>
            </View>
          )}
        </Animated.View>
      </Animated.View>

      {/* 3D Interactive Control Bar Below Card */}
      <View className="flex-row items-center justify-between px-1 mt-2">
        <View className="flex-row items-center gap-1.5 bg-[#142036]/80 border border-white/10 px-2.5 py-1 rounded-full">
          <Rotate3D size={12} color="#F59E0B" />
          <Text className="text-[10px] text-[#CBD5E1] font-medium">
            Drag to 3D tilt · Tap to flip
          </Text>
        </View>

        <Pressable
          onPress={toggleFlip}
          accessibilityRole="button"
          accessibilityLabel="Flip debit card between front and back"
          className="flex-row items-center gap-1 bg-[#38BDF8]/15 border border-[#38BDF8]/30 px-3 py-1 rounded-full active:bg-[#38BDF8]/30"
        >
          <RotateCw size={11} color="#38BDF8" />
          <Text className="text-[10px] font-black text-[#38BDF8] uppercase tracking-wider">
            {isFlipped ? 'SHOW FRONT' : 'SHOW BACK (3D)'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};
