import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  User,
  X,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { StepBadge } from '../components/step-badge';
import { CnicCameraModal } from '../components/cnic-camera-modal';
import { useCnicCamera } from '../hooks/use-cnic-camera';
import { onboardingApi, VerifyNadraResponse } from '../api/onboarding-api';
import { secureStorage } from '@/services/secure-storage';

export function ScanCnicScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string }>();

  // Custom Camera Hook
  const cnicCamera = useCnicCamera({
    name: 'Muhammad Hamza',
    cnic: '42101-1234567-1',
    dob: '1995-08-14',
    expiryDate: '2030-08-14',
    fatherName: 'Tariq Mehmood',
    chipDetected: true,
  });

  // KYC Verification Case State
  const [caseId, setCaseId] = useState<string>('');
  const [isInitializing, setIsInitializing] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerifyNadraResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [tempName, setTempName] = useState(cnicCamera.extractedData.name);
  const [tempCnic, setTempCnic] = useState(cnicCamera.extractedData.cnic);
  const [tempDob, setTempDob] = useState(cnicCamera.extractedData.dob);
  const [tempExpiry, setTempExpiry] = useState(cnicCamera.extractedData.expiryDate);

  // Success Modal State
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  // Active side view in the card preview
  const [viewSide, setViewSide] = useState<'front' | 'back'>('front');

  // Initialize KYC Case on Screen Load
  useEffect(() => {
    let isMounted = true;

    async function init() {
      try {
        setIsInitializing(true);
        const kycCase = await onboardingApi.initKyc();
        if (isMounted && kycCase?.caseId) {
          setCaseId(kycCase.caseId);
        }
      } catch (err: any) {
        console.warn('⚠️ [Init KYC] Fallback caseId created locally:', err.message);
        if (isMounted) {
          setCaseId(`kyc-case-${Date.now()}`);
        }
      } finally {
        if (isMounted) setIsInitializing(false);
      }
    }

    init();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleOpenEditModal = () => {
    setTempName(cnicCamera.extractedData.name);
    setTempCnic(cnicCamera.extractedData.cnic);
    setTempDob(cnicCamera.extractedData.dob);
    setTempExpiry(cnicCamera.extractedData.expiryDate);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = () => {
    cnicCamera.updateExtractedData({
      name: tempName.trim() || 'Muhammad Hamza',
      cnic: tempCnic.trim() || '42101-1234567-1',
      dob: tempDob.trim() || '1995-08-14',
      expiryDate: tempExpiry.trim() || '2030-08-14',
    });
    setIsEditModalOpen(false);
  };

  const handleVerifyNadra = async () => {
    try {
      setIsVerifying(true);
      setErrorMsg(null);

      // Verify against Mock NADRA Service
      const res = await onboardingApi.verifyNadra({
        caseId: caseId || `kyc-auto-${Date.now()}`,
        cnic: cnicCamera.extractedData.cnic,
        name: cnicCamera.extractedData.name,
        dob: cnicCamera.extractedData.dob,
        issueDate: '2020-08-14',
      });

      console.log('✅ [NADRA Verification Result]:', res);
      setVerificationResult(res);
      await secureStorage.saveRegisteredCnic(res.citizen?.cnic || cnicCamera.extractedData.cnic);
      setIsSuccessModalOpen(true);
    } catch (err: any) {
      console.error('❌ [NADRA Verification Error]:', err);
      setErrorMsg(err.message || 'NADRA verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCtaPress = () => {
    if (!cnicCamera.isFrontCaptured) {
      cnicCamera.openCamera('front');
    } else if (!cnicCamera.isBackCaptured) {
      cnicCamera.openCamera('back');
    } else {
      handleVerifyNadra();
    }
  };

  const handleProceedNext = () => {
    setIsSuccessModalOpen(false);
    router.push({
      pathname: '/(onboarding)/liveness-pin' as any,
      params: {
        phone: params.phone || '3001234567',
        cnic: verificationResult?.citizen?.cnic || cnicCamera.extractedData.cnic,
        name: verificationResult?.citizen?.fullName || cnicCamera.extractedData.name,
        iban: verificationResult?.citizen?.iban || 'PK36 SCBL 0000 0011 2345 6702',
      },
    });
  };

  const getCtaText = () => {
    if (isVerifying) return 'VERIFYING WITH NADRA...';
    if (!cnicCamera.isFrontCaptured) return 'CAPTURE CNIC FRONT';
    if (!cnicCamera.isBackCaptured) return 'CAPTURE CNIC BACK & CONTINUE';
    return 'CONFIRM & VERIFY WITH NADRA';
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar Navigation */}
        <View style={styles.navBar}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
          >
            <ArrowLeft size={18} color={colors.textPrimary} />
          </Pressable>

          <StepBadge step={3} totalSteps={5} variant="gold" />
        </View>

        {/* Heading */}
        <View style={styles.headingSection}>
          <Text style={styles.title}>Scan Smart CNIC</Text>
          <Text style={styles.subtitle}>
            Capture front and back. OCR extracts details for your confirmation.
          </Text>
        </View>

        {/* Viewfinder Box with Dashed Gold Border (Interactive Tap to Open Camera) */}
        <Pressable
          onPress={() => cnicCamera.openCamera(viewSide)}
          style={({ pressed }) => [
            styles.viewfinderCard,
            pressed && styles.viewfinderCardPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Tap to open camera scanner"
        >
          {/* Card Top Row */}
          <View style={styles.cardHeaderRow}>
            <Text style={styles.govTitle}>
              {viewSide === 'front' ? 'GOVERNMENT OF PAKISTAN' : 'AUTHORITY OF PAKISTAN'}
            </Text>

            <View style={styles.statusPillsRow}>
              {cnicCamera.bothSidesCaptured ? (
                <View style={styles.chipPill}>
                  <Check size={11} color="#10B981" />
                  <Text style={styles.chipPillText}>BOTH SIDES READY</Text>
                </View>
              ) : cnicCamera.isFrontCaptured && viewSide === 'front' ? (
                <View style={styles.chipPill}>
                  <Check size={11} color="#10B981" />
                  <Text style={styles.chipPillText}>FRONT SCANNED</Text>
                </View>
              ) : (
                <View style={styles.scanPromptPill}>
                  <Camera size={11} color="#F59E0B" />
                  <Text style={styles.scanPromptText}>TAP TO SCAN</Text>
                </View>
              )}
            </View>
          </View>

          {/* Card Middle Row with User Avatar & Info */}
          {viewSide === 'front' ? (
            <View style={styles.cardIdentityRow}>
              <View style={styles.avatarBox}>
                <User size={30} color="#94A3B8" />
              </View>
              <View style={styles.identityDetails}>
                <Text style={styles.identityName}>{cnicCamera.extractedData.name}</Text>
                <Text style={styles.identityCnic}>{cnicCamera.extractedData.cnic}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.cardIdentityRow}>
              <View style={styles.avatarBox}>
                <QrCode size={30} color="#94A3B8" />
              </View>
              <View style={styles.identityDetails}>
                <Text style={styles.identityName}>SMART CNIC BACK</Text>
                <Text style={styles.identityCnic}>Barcode & Security Seal</Text>
              </View>
            </View>
          )}

          {/* Card Bottom Row */}
          <View style={styles.cardFooterRow}>
            <Text style={styles.cardFooterText}>
              EXPIRY: {cnicCamera.extractedData.expiryDate}
            </Text>

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setViewSide(viewSide === 'front' ? 'back' : 'front');
              }}
              hitSlop={8}
            >
              <Text style={styles.flipSideLink}>
                {viewSide === 'front' ? 'Flip to Back ↺' : 'Flip to Front ↺'}
              </Text>
            </Pressable>
          </View>
        </Pressable>

        {/* OCR Review & Edit Card */}
        <View style={styles.ocrReviewCard}>
          <View style={styles.ocrHeaderRow}>
            <Text style={styles.ocrTitle}>OCR EXTRACTED (CONFIRM & EDIT)</Text>
            <Pressable
              onPress={handleOpenEditModal}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Edit OCR details"
            >
              <Text style={styles.editLink}>Edit Details ›</Text>
            </Pressable>
          </View>

          <View style={styles.ocrGrid}>
            <View style={styles.ocrCol}>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>LEGAL NAME</Text>
                <Text style={styles.fieldValueBold}>{cnicCamera.extractedData.name}</Text>
              </View>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>DATE OF BIRTH</Text>
                <Text style={styles.fieldValueNumber}>{cnicCamera.extractedData.dob}</Text>
              </View>
            </View>

            <View style={styles.ocrCol}>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>CNIC NUMBER</Text>
                <Text style={styles.fieldValueBold}>{cnicCamera.extractedData.cnic}</Text>
              </View>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>EXPIRY DATE</Text>
                <Text style={styles.fieldValueNumber}>{cnicCamera.extractedData.expiryDate}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Blur & Glare Quality Rejection Guidance */}
        <View style={styles.qualityCheckCard}>
          <AlertCircle size={17} color="#F59E0B" />
          <Text style={styles.qualityCheckText}>
            <Text style={styles.qualityCheckBold}>Quality Check: </Text>
            Hold steady, avoid light reflections & align all 4 corners.
          </Text>
        </View>

        {errorMsg && (
          <View style={styles.errorBanner}>
            <AlertCircle size={14} color="#EF4444" />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        {/* Bottom CTA Action Button */}
        <View style={styles.ctaContainer}>
          <Pressable
            onPress={handleCtaPress}
            disabled={isVerifying || isInitializing}
            style={({ pressed }) => [
              styles.ctaButton,
              (isVerifying || isInitializing) && styles.ctaButtonDisabled,
              pressed && styles.ctaButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={getCtaText()}
          >
            {isVerifying ? (
              <View style={styles.verifyingRow}>
                <ActivityIndicator size="small" color="#090E17" />
                <Text style={styles.ctaButtonText}>{getCtaText()}</Text>
              </View>
            ) : (
              <Text style={styles.ctaButtonText}>{getCtaText()}</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>

      {/* Camera Capture Modal (Front & Back) */}
      <CnicCameraModal
        visible={cnicCamera.isCameraOpen}
        activeSide={cnicCamera.activeSide}
        captureStep={cnicCamera.captureStep}
        flashMode={cnicCamera.flashMode}
        isShutterActive={cnicCamera.isShutterActive}
        isProcessingOcr={cnicCamera.isProcessingOcr}
        onClose={cnicCamera.closeCamera}
        onSwitchSide={cnicCamera.switchSide}
        onToggleFlash={cnicCamera.toggleFlash}
        onTakePhoto={cnicCamera.takePhoto}
        onRetake={cnicCamera.retakePhoto}
        onConfirm={cnicCamera.confirmPhoto}
      />

      {/* Edit Details Modal */}
      <Modal
        visible={isEditModalOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => Keyboard.dismiss()} />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Confirm & Edit Details</Text>
              <Pressable
                onPress={() => setIsEditModalOpen(false)}
                hitSlop={8}
                style={styles.modalCloseBtn}
              >
                <X size={18} color="#94A3B8" />
              </Pressable>
            </View>

            <Text style={styles.modalSubtitle}>
              Ensure details match your original Government Smart CNIC exactly.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>LEGAL NAME</Text>
              <TextInput
                style={styles.textInput}
                value={tempName}
                onChangeText={setTempName}
                placeholder="Muhammad Hamza"
                placeholderTextColor="#64748B"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>CNIC NUMBER (13-DIGITS)</Text>
              <TextInput
                style={styles.textInput}
                value={tempCnic}
                onChangeText={setTempCnic}
                placeholder="42101-1234567-1"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.inputRow}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>DATE OF BIRTH</Text>
                <TextInput
                  style={styles.textInput}
                  value={tempDob}
                  onChangeText={setTempDob}
                  placeholder="1995-08-14"
                  placeholderTextColor="#64748B"
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>EXPIRY DATE</Text>
                <TextInput
                  style={styles.textInput}
                  value={tempExpiry}
                  onChangeText={setTempExpiry}
                  placeholder="2030-08-14"
                  placeholderTextColor="#64748B"
                />
              </View>
            </View>

            <Pressable onPress={handleSaveEdit} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>SAVE DETAILS</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* NADRA Verification Success Modal */}
      <Modal
        visible={isSuccessModalOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setIsSuccessModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.successModalCard}>
            <View style={styles.successIconBadge}>
              <ShieldCheck size={42} color="#10B981" />
            </View>

            <Text style={styles.successTitle}>NADRA Verisys Matched</Text>
            <Text style={styles.successSubtitle}>
              Identity verified with 100% biometric match score. Pakistani IBAN
              provisioned.
            </Text>

            <View style={styles.citizenProfileCard}>
              <View style={styles.citizenRow}>
                <Text style={styles.citizenLabel}>Verified Citizen</Text>
                <Text style={styles.citizenVal}>{verificationResult?.citizen?.fullName || cnicCamera.extractedData.name}</Text>
              </View>

              <View style={styles.citizenRow}>
                <Text style={styles.citizenLabel}>CNIC Number</Text>
                <Text style={styles.citizenValTnum}>{verificationResult?.citizen?.cnic || cnicCamera.extractedData.cnic}</Text>
              </View>

              <View style={styles.citizenRow}>
                <Text style={styles.citizenLabel}>Father Name</Text>
                <Text style={styles.citizenVal}>{verificationResult?.citizen?.fatherName || cnicCamera.extractedData.fatherName || 'Tariq Mehmood'}</Text>
              </View>

              <View style={styles.citizenRow}>
                <Text style={styles.citizenLabel}>IBAN</Text>
                <Text style={styles.citizenValIban}>
                  {verificationResult?.citizen?.iban || 'PK36 SCBL 0000 0011 2345 6702'}
                </Text>
              </View>
            </View>

            <Pressable onPress={handleProceedNext} style={styles.proceedBtn}>
              <Text style={styles.proceedBtnText}>PROCEED TO PIN SETUP</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#080D1A',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
    justifyContent: 'space-between',
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingSection: {
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#94A3B8',
    marginTop: 4,
  },
  viewfinderCard: {
    minHeight: 205,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#F59E0B',
    borderRadius: 16,
    backgroundColor: 'rgba(20, 32, 54, 0.65)',
    padding: 16,
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  viewfinderCardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.995 }],
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  govTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  statusPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  chipPillText: {
    color: '#10B981',
    fontSize: 10.5,
    fontWeight: '800',
  },
  scanPromptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  scanPromptText: {
    color: '#F59E0B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  cardIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginVertical: 14,
  },
  avatarBox: {
    width: 52,
    height: 64,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityDetails: {
    gap: 4,
  },
  identityName: {
    fontSize: 18.5,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.2,
  },
  identityCnic: {
    fontSize: 15,
    color: '#CBD5E1',
    fontWeight: '600',
    ...typography.tnum,
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardFooterText: {
    fontSize: 11.5,
    color: '#94A3B8',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  flipSideLink: {
    color: '#F59E0B',
    fontSize: 11.5,
    fontWeight: '700',
  },
  ocrReviewCard: {
    backgroundColor: 'rgba(20, 32, 54, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 14,
    padding: 16,
    marginBottom: spacing.lg,
  },
  ocrHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  ocrTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#38BDF8',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  editLink: {
    fontSize: 13,
    color: '#F59E0B',
    fontWeight: '700',
  },
  ocrGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  ocrCol: {
    flex: 1,
    gap: 12,
  },
  fieldBox: {
    gap: 3,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.4,
  },
  fieldValueBold: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  fieldValueNumber: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
    ...typography.tnum,
  },
  qualityCheckCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: spacing.lg,
  },
  qualityCheckText: {
    fontSize: 12.5,
    color: '#F8FAFC',
    flex: 1,
    lineHeight: 18,
  },
  qualityCheckBold: {
    fontWeight: '800',
    color: '#F59E0B',
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: 11.5,
    color: '#FCA5A5',
    flex: 1,
  },
  ctaContainer: {
    marginTop: 'auto',
    paddingTop: spacing.sm,
  },
  ctaButton: {
    backgroundColor: '#F59E0B',
    borderRadius: 16,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
  },
  ctaButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  ctaButtonDisabled: {
    opacity: 0.7,
  },
  ctaButtonText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#090E17',
    letterSpacing: 0.6,
  },
  verifyingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#0F1A2E',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 16,
    marginBottom: 4,
  },
  inputGroup: {
    gap: 4,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  textInput: {
    backgroundColor: 'rgba(20, 32, 54, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#F59E0B',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  saveBtnText: {
    color: '#090E17',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  successModalCard: {
    backgroundColor: '#0F1A2E',
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 14,
    width: '100%',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 12,
  },
  successIconBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 2,
    borderColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  successTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 13.5,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 8,
  },
  citizenProfileCard: {
    width: '100%',
    backgroundColor: 'rgba(20, 32, 54, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 16,
    gap: 12,
    marginVertical: 6,
  },
  citizenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  citizenLabel: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '600',
  },
  citizenVal: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  citizenValTnum: {
    fontSize: 15,
    color: '#38BDF8',
    fontWeight: '800',
    ...typography.tnum,
  },
  citizenValIban: {
    fontSize: 13.5,
    color: '#F59E0B',
    fontWeight: '800',
    ...typography.tnum,
  },
  proceedBtn: {
    width: '100%',
    height: 56,
    backgroundColor: '#10B981',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  proceedBtnText: {
    color: '#090E17',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
});
