import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  QrCode,
  RotateCcw,
  Sparkles,
  User,
  X,
  Zap,
  ZapOff,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { CnicSide, CameraCaptureStep } from '../hooks/use-cnic-camera';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = Math.min(SCREEN_WIDTH - 40, 360);
const CARD_HEIGHT = Math.round(CARD_WIDTH / 1.586); // Standard ISO ID-1 aspect ratio (~210-220px)

interface CnicCameraModalProps {
  visible: boolean;
  activeSide: CnicSide;
  captureStep: CameraCaptureStep;
  flashMode: 'off' | 'on' | 'auto';
  isShutterActive: boolean;
  isProcessingOcr: boolean;
  onClose: () => void;
  onSwitchSide: (side: CnicSide) => void;
  onToggleFlash: () => void;
  onTakePhoto: () => void;
  onRetake: () => void;
  onConfirm: () => void;
}

export function CnicCameraModal({
  visible,
  activeSide,
  captureStep,
  flashMode,
  isShutterActive,
  isProcessingOcr,
  onClose,
  onSwitchSide,
  onToggleFlash,
  onTakePhoto,
  onRetake,
  onConfirm,
}: CnicCameraModalProps) {
  // Laser scan line vertical animation
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible || captureStep !== 'capturing') return;

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();
    return () => loop.stop();
  }, [visible, captureStep, scanAnim]);

  const translateY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [6, CARD_HEIGHT - 12],
  });

  const isFront = activeSide === 'front';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />

        {/* Shutter White Flash Effect */}
        {isShutterActive && <View style={styles.shutterFlash} pointerEvents="none" />}

        {/* Top Header Bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={onClose}
            style={styles.iconCircleBtn}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close camera"
          >
            <X size={20} color="#FFFFFF" />
          </Pressable>

          <View style={styles.sideBadge}>
            <Camera size={14} color="#F59E0B" />
            <Text style={styles.sideBadgeText}>
              {isFront ? 'CNIC FRONT (SIDE 1/2)' : 'CNIC BACK (SIDE 2/2)'}
            </Text>
          </View>

          <Pressable
            onPress={onToggleFlash}
            style={styles.iconCircleBtn}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Toggle camera flash"
          >
            {flashMode === 'off' ? (
              <ZapOff size={18} color="#94A3B8" />
            ) : (
              <Zap size={18} color="#F59E0B" />
            )}
          </Pressable>
        </View>

        {/* Instructions */}
        <View style={styles.instructionContainer}>
          <Text style={styles.instructionTitle}>
            {captureStep === 'preview'
              ? isFront
                ? 'Front Side Captured'
                : 'Back Side Captured'
              : isFront
              ? 'Fit Front of Smart CNIC'
              : 'Fit Back of Smart CNIC'}
          </Text>
          <Text style={styles.instructionDesc}>
            {captureStep === 'preview'
              ? 'Check clarity and make sure all details are readable.'
              : 'Align all 4 corners inside the golden frame. Avoid glare.'}
          </Text>
        </View>

        {/* Camera Viewfinder Viewport */}
        <View style={styles.viewfinderContainer}>
          <View style={[styles.cardFrame, { width: CARD_WIDTH, height: CARD_HEIGHT }]}>
            {/* 4 Glowing Corner Guides */}
            <View style={[styles.cornerGuide, styles.cornerTL]} />
            <View style={[styles.cornerGuide, styles.cornerTR]} />
            <View style={[styles.cornerGuide, styles.cornerBL]} />
            <View style={[styles.cornerGuide, styles.cornerBR]} />

            {/* Laser Scanning Beam (when in capturing mode) */}
            {captureStep === 'capturing' && (
              <Animated.View
                style={[
                  styles.scanLine,
                  {
                    transform: [{ translateY }],
                  },
                ]}
              />
            )}

            {/* Viewfinder Content: Live Silhouette or Captured Preview */}
            {captureStep === 'preview' ? (
              // Captured Preview Card Representation
              <View style={styles.previewCardContent}>
                <View style={styles.previewCardTop}>
                  <Text style={styles.previewCardGov}>
                    {isFront ? 'GOVERNMENT OF PAKISTAN' : 'AUTHORITY OF PAKISTAN'}
                  </Text>
                  <View style={styles.capturedStatusPill}>
                    <Check size={11} color="#10B981" />
                    <Text style={styles.capturedStatusText}>CAPTURED</Text>
                  </View>
                </View>

                {isFront ? (
                  <View style={styles.previewIdentityRow}>
                    <View style={styles.previewAvatarBox}>
                      <User size={32} color="#F8FAFC" />
                    </View>
                    <View style={styles.previewIdentityInfo}>
                      <Text style={styles.previewNameText}>Muhammad Hamza</Text>
                      <Text style={styles.previewCnicText}>42101-1234567-1</Text>
                      <Text style={styles.previewMetaText}>DOB: 14.08.1995 · EXP: 14.08.2030</Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.previewBackRow}>
                    <View style={styles.previewQrBox}>
                      <QrCode size={38} color="#94A3B8" />
                    </View>
                    <View style={styles.previewBackInfo}>
                      <Text style={styles.previewBackTitle}>PAKISTAN SMART IDENTITY</Text>
                      <Text style={styles.previewBackSub}>Registered Address & Family Tree</Text>
                      <Text style={styles.previewBackMeta}>Security Barcode Verified ✓</Text>
                    </View>
                  </View>
                )}

                <View style={styles.previewCardBottom}>
                  <Text style={styles.previewFooterText}>
                    {isFront ? 'CHIP DETECTED · HIGH RESOLUTION' : 'QR CODE DETECTED · READY'}
                  </Text>
                  <Text style={styles.previewFooterText}>NO GLARE DETECTED</Text>
                </View>
              </View>
            ) : (
              // Live Scanning Silhouette & Alignment Markers
              <View style={styles.liveCardSilhouette}>
                <View style={styles.silhouetteHeader}>
                  <Text style={styles.silhouetteGov}>
                    {isFront ? 'ISLAMIC REPUBLIC OF PAKISTAN' : 'NATIONAL DATABASE & REGISTRATION'}
                  </Text>
                </View>

                <View style={styles.silhouetteBody}>
                  {isFront ? (
                    <View style={styles.silhouetteFrontRow}>
                      <View style={styles.silhouetteAvatar}>
                        <User size={30} color="rgba(255, 255, 255, 0.25)" />
                      </View>
                      <View style={styles.silhouetteLines}>
                        <View style={[styles.placeholderLine, { width: '80%' }]} />
                        <View style={[styles.placeholderLine, { width: '60%' }]} />
                        <View style={[styles.placeholderLine, { width: '45%' }]} />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.silhouetteBackRow}>
                      <View style={styles.silhouetteQr}>
                        <QrCode size={36} color="rgba(255, 255, 255, 0.25)" />
                      </View>
                      <View style={styles.silhouetteLines}>
                        <View style={[styles.placeholderLine, { width: '85%' }]} />
                        <View style={[styles.placeholderLine, { width: '70%' }]} />
                        <View style={[styles.placeholderLine, { width: '50%' }]} />
                      </View>
                    </View>
                  )}
                </View>

                <View style={styles.silhouetteFooter}>
                  <Text style={styles.silhouetteGuide}>
                    {isFront ? 'SMART CNIC FRONT' : 'SMART CNIC BACK'}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Quality & Alignment Pill Status */}
          <View style={styles.qualityPillsRow}>
            <View style={styles.qualityPill}>
              <CheckCircle2 size={13} color="#10B981" />
              <Text style={styles.qualityPillText}>4 Corners Aligned</Text>
            </View>

            <View style={styles.qualityPill}>
              <Sparkles size={13} color="#F59E0B" />
              <Text style={styles.qualityPillText}>Lighting Optimal</Text>
            </View>
          </View>
        </View>

        {/* Bottom Controls / Shutter Bar */}
        <View style={styles.bottomControlsContainer}>
          {captureStep === 'preview' ? (
            // Preview Actions: Retake or Confirm
            <View style={styles.previewActionsRow}>
              <Pressable
                onPress={onRetake}
                style={styles.retakeButton}
                accessibilityRole="button"
                accessibilityLabel="Retake photograph"
              >
                <RotateCcw size={16} color="#FFFFFF" />
                <Text style={styles.retakeButtonText}>RETAKE</Text>
              </Pressable>

              <Pressable
                onPress={onConfirm}
                style={styles.confirmButton}
                accessibilityRole="button"
                accessibilityLabel={isFront ? 'Confirm and capture back' : 'Confirm and process OCR'}
              >
                <Text style={styles.confirmButtonText}>
                  {isFront ? 'CONFIRM & CAPTURE BACK' : 'CONFIRM & EXTRACT OCR'}
                </Text>
              </Pressable>
            </View>
          ) : (
            // Live Shutter Controls
            <View style={styles.shutterRow}>
              {/* Left Switch Option */}
              <Pressable
                onPress={() => onSwitchSide(isFront ? 'back' : 'front')}
                style={styles.switchSideBtn}
                accessibilityRole="button"
                accessibilityLabel="Switch CNIC side"
              >
                <Text style={styles.switchSideText}>{isFront ? 'Switch Back' : 'Switch Front'}</Text>
              </Pressable>

              {/* Shutter Button with tactile styling */}
              <Pressable
                onPress={onTakePhoto}
                style={({ pressed }) => [
                  styles.shutterOuterRing,
                  pressed && styles.shutterOuterPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Capture photo"
              >
                <View style={styles.shutterInnerCircle} />
              </Pressable>

              {/* Balance spacer */}
              <View style={styles.switchSideSpacer} />
            </View>
          )}

          <Text style={styles.footerGuidance}>
            Hold phone steady directly over CNIC. Automated OCR extraction runs on confirm.
          </Text>
        </View>

        {/* OCR Processing Full Overlay */}
        {isProcessingOcr && (
          <View style={styles.processingOverlay}>
            <View style={styles.processingCard}>
              <ActivityIndicator size="large" color="#F59E0B" />
              <Text style={styles.processingTitle}>Extracting CNIC Data</Text>
              <Text style={styles.processingSub}>
                Running computer vision & OCR algorithms to read Name, CNIC and validity...
              </Text>
            </View>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050811',
    justifyContent: 'space-between',
  },
  shutterFlash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#FFFFFF',
    zIndex: 999,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 24 : 10,
    paddingBottom: 10,
  },
  iconCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  sideBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderWidth: 1.2,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  sideBadgeText: {
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  instructionContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginVertical: 4,
  },
  instructionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  instructionDesc: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'center',
  },
  viewfinderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 'auto',
  },
  cardFrame: {
    borderRadius: 18,
    backgroundColor: 'rgba(20, 32, 54, 0.50)',
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: 16,
  },
  cornerGuide: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: '#F59E0B',
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
    borderTopLeftRadius: 18,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
    borderTopRightRadius: 18,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
    borderBottomLeftRadius: 18,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
    borderBottomRightRadius: 18,
  },
  scanLine: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 2.5,
    backgroundColor: '#F59E0B',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 8,
  },
  liveCardSilhouette: {
    flex: 1,
    justifyContent: 'space-between',
  },
  silhouetteHeader: {
    alignItems: 'center',
  },
  silhouetteGov: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 1,
  },
  silhouetteBody: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  silhouetteFrontRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  silhouetteAvatar: {
    width: 52,
    height: 64,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  silhouetteLines: {
    flex: 1,
    gap: 10,
  },
  placeholderLine: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  silhouetteBackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  silhouetteQr: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  silhouetteFooter: {
    alignItems: 'center',
  },
  silhouetteGuide: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(245, 158, 11, 0.7)',
    letterSpacing: 1.2,
  },
  previewCardContent: {
    flex: 1,
    backgroundColor: 'rgba(20, 32, 54, 0.95)',
    borderRadius: 12,
    padding: 12,
    justifyContent: 'space-between',
  },
  previewCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewCardGov: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  capturedStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  capturedStatusText: {
    color: '#10B981',
    fontSize: 10,
    fontWeight: '800',
  },
  previewIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 8,
  },
  previewAvatarBox: {
    width: 50,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#0F2942',
    borderWidth: 1,
    borderColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewIdentityInfo: {
    gap: 3,
  },
  previewNameText: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  previewCnicText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#38BDF8',
    ...typography.tnum,
  },
  previewMetaText: {
    fontSize: 10.5,
    color: '#94A3B8',
    marginTop: 2,
    ...typography.tnum,
  },
  previewBackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 8,
  },
  previewQrBox: {
    width: 54,
    height: 54,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBackInfo: {
    gap: 3,
  },
  previewBackTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  previewBackSub: {
    fontSize: 11,
    color: '#94A3B8',
  },
  previewBackMeta: {
    fontSize: 10.5,
    color: '#10B981',
    fontWeight: '600',
  },
  previewCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewFooterText: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
  },
  qualityPillsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  qualityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(20, 32, 54, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  qualityPillText: {
    fontSize: 11.5,
    color: '#F8FAFC',
    fontWeight: '600',
  },
  bottomControlsContainer: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'android' ? 24 : 14,
    alignItems: 'center',
    gap: 14,
  },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 16,
  },
  switchSideBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  switchSideText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  switchSideSpacer: {
    width: 80,
  },
  shutterOuterRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
  },
  shutterOuterPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.85,
  },
  shutterInnerCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FFFFFF',
  },
  previewActionsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  retakeButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  confirmButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#F59E0B',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  confirmButtonText: {
    color: '#090E17',
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  footerGuidance: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 15,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(5, 8, 17, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    zIndex: 900,
  },
  processingCard: {
    backgroundColor: '#0F1A2E',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  processingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  processingSub: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
  },
});
