import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
  Check,
  CheckCircle2,
  ShieldCheck,
  User,
  X,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { StepBadge } from '../components/step-badge';
import { onboardingApi, VerifyNadraResponse } from '../api/onboarding-api';

export function ScanCnicScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string }>();

  // CNIC and KYC State
  const [caseId, setCaseId] = useState<string>('');
  const [isInitializing, setIsInitializing] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [legalName, setLegalName] = useState('HAMZA TARIQ');
  const [cnicNumber, setCnicNumber] = useState('35201-1234567-9');
  const [dob, setDob] = useState('14-08-1994');
  const [expiryDate, setExpiryDate] = useState('14-08-2032');
  const [verificationResult, setVerificationResult] = useState<VerifyNadraResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [tempName, setTempName] = useState(legalName);
  const [tempCnic, setTempCnic] = useState(cnicNumber);
  const [tempDob, setTempDob] = useState(dob);
  const [tempExpiry, setTempExpiry] = useState(expiryDate);

  // Success Modal State
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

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

        // Run OCR simulation/extraction
        try {
          const ocrRes = await onboardingApi.runOcr();
          if (isMounted && ocrRes) {
            if (ocrRes.name) setLegalName(ocrRes.name);
            if (ocrRes.cnic) setCnicNumber(ocrRes.cnic);
            if (ocrRes.dob) setDob(ocrRes.dob);
            if (ocrRes.expiryDate) setExpiryDate(ocrRes.expiryDate);
          }
        } catch {
          // Keep defaults if OCR fallback is used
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
    setTempName(legalName);
    setTempCnic(cnicNumber);
    setTempDob(dob);
    setTempExpiry(expiryDate);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = () => {
    setLegalName(tempName.trim() || 'HAMZA TARIQ');
    setCnicNumber(tempCnic.trim() || '35201-1234567-9');
    setDob(tempDob.trim() || '14-08-1994');
    setExpiryDate(tempExpiry.trim() || '14-08-2032');
    setIsEditModalOpen(false);
  };

  const handleCaptureAndContinue = async () => {
    try {
      setIsVerifying(true);
      setErrorMsg(null);

      // Verify against Mock NADRA Service
      const res = await onboardingApi.verifyNadra({
        caseId: caseId || `kyc-auto-${Date.now()}`,
        cnic: cnicNumber,
        name: legalName,
        dob: dob,
        issueDate: '2022-08-14',
      });

      console.log('✅ [NADRA Verification Result]:', res);
      setVerificationResult(res);
      setIsSuccessModalOpen(true);
    } catch (err: any) {
      console.error('❌ [NADRA Verification Error]:', err);
      setErrorMsg(err.message || 'NADRA verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleProceedNext = () => {
    setIsSuccessModalOpen(false);
    // Proceed to Step 4 & 5 or Auth flow
    router.replace('/(auth)/welcome' as any);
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

          <View style={styles.navRightGroup}>
            <StepBadge step={3} totalSteps={5} label="Scan ID" variant="gold" />

            <View style={styles.scanStatusGroup}>
              <View style={styles.frontPill}>
                <Text style={styles.frontPillText}>FRONT ✓</Text>
              </View>
              <View style={styles.backPill}>
                <Text style={styles.backPillText}>BACK 📷</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Heading */}
        <View style={styles.headingSection}>
          <Text style={styles.title}>Scan Smart CNIC</Text>
          <Text style={styles.subtitle}>
            Capture front and back. OCR extracts details for your confirmation.
          </Text>
        </View>

        {/* Viewfinder Box with Dashed Gold Border */}
        <View style={styles.viewfinderCard}>
          {/* Card Top Row */}
          <View style={styles.cardHeaderRow}>
            <Text style={styles.govTitle}>GOVERNMENT OF PAKISTAN</Text>
            <View style={styles.chipPill}>
              <Text style={styles.chipPillText}>CHIP DETECTED</Text>
            </View>
          </View>

          {/* Card Middle Row with User Avatar & Info */}
          <View style={styles.cardIdentityRow}>
            <View style={styles.avatarBox}>
              <User size={22} color="#94A3B8" />
            </View>
            <View style={styles.identityDetails}>
              <Text style={styles.identityName}>{legalName}</Text>
              <Text style={styles.identityCnic}>{cnicNumber}</Text>
            </View>
          </View>

          {/* Card Bottom Row */}
          <View style={styles.cardFooterRow}>
            <Text style={styles.cardFooterText}>EXPIRY: {expiryDate}</Text>
            <Text style={styles.cardFooterText}>DIRECT S3 UPLOAD</Text>
          </View>
        </View>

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
                <Text style={styles.fieldValueBold}>{legalName}</Text>
              </View>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>DATE OF BIRTH</Text>
                <Text style={styles.fieldValueNumber}>{dob}</Text>
              </View>
            </View>

            <View style={styles.ocrCol}>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>CNIC NUMBER</Text>
                <Text style={styles.fieldValueBold}>{cnicNumber}</Text>
              </View>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldLabel}>EXPIRY DATE</Text>
                <Text style={styles.fieldValueNumber}>{expiryDate}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Blur & Glare Quality Rejection Guidance */}
        <View style={styles.qualityCheckCard}>
          <AlertCircle size={15} color="#F59E0B" />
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
            onPress={handleCaptureAndContinue}
            disabled={isVerifying || isInitializing}
            style={({ pressed }) => [
              styles.ctaButton,
              (isVerifying || isInitializing) && styles.ctaButtonDisabled,
              pressed && styles.ctaButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Capture CNIC Back and Continue"
          >
            {isVerifying ? (
              <View style={styles.verifyingRow}>
                <ActivityIndicator size="small" color="#090E17" />
                <Text style={styles.ctaButtonText}>VERIFYING WITH NADRA...</Text>
              </View>
            ) : (
              <Text style={styles.ctaButtonText}>
                CAPTURE CNIC BACK & CONTINUE →
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>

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
                placeholder="HAMZA TARIQ"
                placeholderTextColor="#64748B"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>CNIC NUMBER (13-DIGITS)</Text>
              <TextInput
                style={styles.textInput}
                value={tempCnic}
                onChangeText={setTempCnic}
                placeholder="35201-1234567-9"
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
                  placeholder="14-08-1994"
                  placeholderTextColor="#64748B"
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>EXPIRY DATE</Text>
                <TextInput
                  style={styles.textInput}
                  value={tempExpiry}
                  onChangeText={setTempExpiry}
                  placeholder="14-08-2032"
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
              <ShieldCheck size={36} color="#10B981" />
            </View>

            <Text style={styles.successTitle}>NADRA Verisys Matched</Text>
            <Text style={styles.successSubtitle}>
              Identity verified with 100% biometric match score. Pakistani IBAN
              provisioned.
            </Text>

            <View style={styles.citizenProfileCard}>
              <View style={styles.citizenRow}>
                <Text style={styles.citizenLabel}>Verified Citizen</Text>
                <Text style={styles.citizenVal}>{verificationResult?.citizen?.fullName || legalName}</Text>
              </View>

              <View style={styles.citizenRow}>
                <Text style={styles.citizenLabel}>CNIC Number</Text>
                <Text style={styles.citizenValTnum}>{verificationResult?.citizen?.cnic || cnicNumber}</Text>
              </View>

              <View style={styles.citizenRow}>
                <Text style={styles.citizenLabel}>Father Name</Text>
                <Text style={styles.citizenVal}>{verificationResult?.citizen?.fatherName || 'Muhammad Tariq'}</Text>
              </View>

              <View style={styles.citizenRow}>
                <Text style={styles.citizenLabel}>Provisioned IBAN</Text>
                <Text style={styles.citizenValIban}>
                  {verificationResult?.citizen?.iban || 'PK36BANK0000001123456702'}
                </Text>
              </View>
            </View>

            <Pressable onPress={handleProceedNext} style={styles.proceedBtn}>
              <Text style={styles.proceedBtnText}>PROCEED TO PIN SETUP →</Text>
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
  navRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  scanStatusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  frontPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  frontPillText: {
    color: '#10B981',
    fontSize: 9.5,
    fontWeight: '700',
  },
  backPill: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  backPillText: {
    color: '#F59E0B',
    fontSize: 9.5,
    fontWeight: '700',
  },
  headingSection: {
    marginBottom: spacing.md,
  },
  title: {
    ...typography.title1,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  subtitle: {
    ...typography.subhead,
    color: '#94A3B8',
    marginTop: 4,
    lineHeight: 18,
  },
  viewfinderCard: {
    minHeight: 145,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#F59E0B',
    borderRadius: 12,
    backgroundColor: 'rgba(20, 32, 54, 0.65)',
    padding: 12,
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  govTitle: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  chipPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  chipPillText: {
    color: '#10B981',
    fontSize: 9,
    fontWeight: '700',
  },
  cardIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
  },
  avatarBox: {
    width: 38,
    height: 46,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityDetails: {
    gap: 2,
  },
  identityName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#F8FAFC',
    letterSpacing: 0.2,
  },
  identityCnic: {
    fontSize: 12,
    color: '#94A3B8',
    ...typography.tnum,
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardFooterText: {
    fontSize: 9.5,
    color: '#94A3B8',
    fontWeight: '500',
  },
  ocrReviewCard: {
    backgroundColor: 'rgba(20, 32, 54, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 10,
    padding: 12,
    marginBottom: spacing.md,
  },
  ocrHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ocrTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#38BDF8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  editLink: {
    fontSize: 11,
    color: '#F59E0B',
    fontWeight: '700',
  },
  ocrGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  ocrCol: {
    flex: 1,
    gap: 8,
  },
  fieldBox: {
    gap: 2,
  },
  fieldLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#94A3B8',
  },
  fieldValueBold: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  fieldValueNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    ...typography.tnum,
  },
  qualityCheckCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderRadius: 8,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.lg,
  },
  qualityCheckText: {
    fontSize: 11,
    color: '#F8FAFC',
    flex: 1,
    lineHeight: 16,
  },
  qualityCheckBold: {
    fontWeight: '700',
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
    borderRadius: 14,
    height: 52,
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
    fontSize: 13.5,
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
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 10,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 12,
  },
  successIconBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1.5,
    borderColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  successTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 17,
  },
  citizenProfileCard: {
    width: '100%',
    backgroundColor: 'rgba(20, 32, 54, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginVertical: 6,
  },
  citizenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  citizenLabel: {
    fontSize: 11,
    color: '#94A3B8',
  },
  citizenVal: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  citizenValTnum: {
    fontSize: 12,
    color: '#38BDF8',
    fontWeight: '700',
    ...typography.tnum,
  },
  citizenValIban: {
    fontSize: 11,
    color: '#F59E0B',
    fontWeight: '700',
    ...typography.tnum,
  },
  proceedBtn: {
    width: '100%',
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  proceedBtnText: {
    color: '#090E17',
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
