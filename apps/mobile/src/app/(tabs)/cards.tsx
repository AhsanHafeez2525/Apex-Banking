import React, { useState, useEffect, useCallback } from 'react';
import {
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, Pressable } from '@/tw';
import { ShieldCheck, AlertCircle, KeyRound, ShieldAlert, Sparkles, Truck } from 'lucide-react-native';
import {
  cardsApi,
  DebitCard,
  DebitCardVisual,
  CardControlsCard,
  SpendingLimitsCard,
  FreezeConfirmSheet,
  LimitEditorModal,
  PinSessionModal,
  ReportLostModal,
  CardReplacement,
} from '@/features/cards';
import { biometricService } from '@/services/biometric-service';

export default function CardsTab() {
  const insets = useSafeAreaInsets();

  const [cards, setCards] = useState<DebitCard[]>([]);
  const [activeCard, setActiveCard] = useState<DebitCard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successToast, setSuccessToast] = useState('');

  // Modals & Sheets
  const [isFreezeSheetVisible, setIsFreezeSheetVisible] = useState(false);
  const [isLimitModalVisible, setIsLimitModalVisible] = useState(false);
  const [isPinModalVisible, setIsPinModalVisible] = useState(false);
  const [isReportLostModalVisible, setIsReportLostModalVisible] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Load cards from API
  const loadCards = useCallback(async () => {
    try {
      setErrorMessage('');
      const data = await cardsApi.getCards();
      setCards(data);
      if (data.length > 0) {
        setActiveCard(data[0]);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load debit card details.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadCards();
  };

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(''), 4000);
  };

  // Toggle Freeze Action (DI-18 / CRD-2)
  const handleToggleFreeze = async () => {
    if (!activeCard) return;

    if (activeCard.status === 'frozen') {
      // Unfreeze flow: Requires biometric authentication (TC-CRD-02)
      const authRes = await biometricService.authenticate(
        `Authenticate to unfreeze card ending ${activeCard.last4}`,
      );
      if (!authRes.success) {
        Alert.alert('Authentication Failed', authRes.error || 'Biometric required to unfreeze');
        return;
      }

      setIsActionLoading(true);
      try {
        const res = await cardsApi.unfreezeCard(activeCard.id);
        setActiveCard(res.card);
        showToast('Card unfrozen successfully. All channels active.');
      } catch (err: any) {
        Alert.alert('Unfreeze Error', err.message || 'Failed to unfreeze card.');
      } finally {
        setIsActionLoading(false);
      }
    } else {
      // Freeze flow: Open confirmation sheet first
      setIsFreezeSheetVisible(true);
    }
  };

  // Confirm Freeze (No biometric required for emergency freeze)
  const handleConfirmFreeze = async () => {
    if (!activeCard) return;

    setIsActionLoading(true);
    try {
      const res = await cardsApi.freezeCard(activeCard.id);
      setActiveCard(res.card);
      setIsFreezeSheetVisible(false);
      showToast('Card frozen successfully. All payments blocked.');
    } catch (err: any) {
      Alert.alert('Freeze Error', err.message || 'Failed to freeze card.');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Toggle E-Commerce
  const handleToggleEcommerce = async (value: boolean) => {
    if (!activeCard) return;

    try {
      const updated = await cardsApi.updateControls(activeCard.id, {
        ecommerce: value,
      });
      setActiveCard(updated);
      showToast(value ? 'Online e-commerce enabled.' : 'Online e-commerce disabled.');
    } catch (err: any) {
      Alert.alert('Control Error', err.message || 'Failed to update e-commerce setting.');
    }
  };

  // Toggle International
  const handleToggleInternational = async (value: boolean) => {
    if (!activeCard) return;

    try {
      const updated = await cardsApi.updateControls(activeCard.id, {
        international: value,
      });
      setActiveCard(updated);
      showToast(value ? 'International transactions enabled.' : 'International transactions disabled.');
    } catch (err: any) {
      Alert.alert('Control Error', err.message || 'Failed to update international setting.');
    }
  };

  // Save Limits from Modal
  const handleSaveLimits = async (limits: {
    atmLimit: string;
    posLimit: string;
    ecommerceLimit: string;
  }) => {
    if (!activeCard) return;

    setIsActionLoading(true);
    try {
      const updated = await cardsApi.updateControls(activeCard.id, {
        atmLimit: { amount: limits.atmLimit },
        posLimit: { amount: limits.posLimit },
        ecommerceLimit: { amount: limits.ecommerceLimit },
      });
      setActiveCard(updated);
      setIsLimitModalVisible(false);
      showToast('Daily spending limits updated successfully.');
    } catch (err: any) {
      Alert.alert('Limit Error', err.message || 'Failed to update spending limits.');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Launch Processor PIN Session (CRD-3)
  const handleLaunchPinSession = async () => {
    if (!activeCard) return;

    setIsActionLoading(true);
    try {
      const session = await cardsApi.createPinSession(activeCard.id);
      setIsPinModalVisible(false);
      Alert.alert(
        'PIN Session Initialized',
        `Secure session token created: ${session.sessionToken.slice(0, 10)}•••\n\nDirecting to 1LINK secure processor portal. (Valid for 120s)`,
        [{ text: 'OK' }],
      );
    } catch (err: any) {
      Alert.alert('PIN Error', err.message || 'Could not create PIN session.');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Report Lost Submission (CRD-5)
  const handleSubmitReportLost = async (
    reason: 'lost' | 'stolen' | 'damaged',
  ): Promise<CardReplacement | null> => {
    if (!activeCard) return null;

    setIsActionLoading(true);
    try {
      const res = await cardsApi.reportLost(activeCard.id, { reason });
      setActiveCard(res.card);
      return res.replacement;
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-[#080D1A]">
      {/* Top Header Area (Matching Screen 13) */}
      <View
        style={{ paddingTop: Math.max(insets.top + 8, 48) }}
        className="px-4 pb-2 bg-[#080D1A]"
      >
        <Text className="text-2xl font-black text-white">
          Card Management
        </Text>
        <Text className="text-xs text-[#94A3B8] mt-0.5">
          Hardware-grade controls & instant freeze
        </Text>
      </View>

      {/* Main Scrollable Body */}
      <ScrollView
        className="flex-1 px-4 pt-2"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#F59E0B"
            colors={['#F59E0B']}
          />
        }
      >
        {/* Success Toast */}
        {successToast ? (
          <View className="mb-3 p-3 bg-[#10B981]/15 border border-[#10B981]/30 rounded-xl flex-row items-center gap-2">
            <Sparkles size={15} color="#10B981" />
            <Text className="text-xs text-[#10B981] font-bold flex-1">
              {successToast}
            </Text>
          </View>
        ) : null}

        {/* Error Banner */}
        {errorMessage ? (
          <View className="mb-3 p-3 bg-[#EF4444]/15 border border-[#EF4444]/30 rounded-xl flex-row items-center gap-2">
            <AlertCircle size={15} color="#EF4444" />
            <Text className="text-xs text-[#EF4444] flex-1 font-medium">
              {errorMessage}
            </Text>
          </View>
        ) : null}

        {isLoading ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator size="large" color="#F59E0B" />
            <Text className="text-xs text-[#94A3B8] mt-3 font-medium">
              Loading debit card security profile...
            </Text>
          </View>
        ) : activeCard ? (
          <>
            {/* 3D Titanium Debit Card Visual (Screen 13 / DI-11) */}
            <DebitCardVisual card={activeCard} />

            {/* Replacement Card Alert Banner if card reported lost */}
            {activeCard.replacement && (
              <View className="bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-2xl p-4 mb-4 flex-row items-start gap-3">
                <Truck size={20} color="#F59E0B" className="mt-0.5" />
                <View className="flex-1">
                  <View className="flex-row items-center justify-between mb-0.5">
                    <Text className="text-xs font-bold text-white">
                      Replacement On Its Way
                    </Text>
                    <Text className="text-[10px] font-mono font-bold text-[#F59E0B]">
                      {activeCard.replacement.reference}
                    </Text>
                  </View>
                  <Text className="text-xs text-[#CBD5E1]" style={{ lineHeight: 18 }}>
                    Estimated delivery in {activeCard.replacement.etaDays} business days to your registered address.
                  </Text>
                </View>
              </View>
            )}

            {/* Action Buttons Row: Change PIN & Report Lost (Screen 13 / CRD-3 / CRD-5) */}
            {/* NO ARROW ICONS! */}
            <View className="flex-row gap-3 mb-4">
              {/* Change PIN (CRD-3) */}
              <Pressable
                onPress={() => setIsPinModalVisible(true)}
                disabled={activeCard.status === 'blocked_lost'}
                accessibilityRole="button"
                accessibilityLabel="Change debit card PIN"
                className={`flex-1 py-3 px-3.5 rounded-xl border flex-row items-center justify-center gap-2 ${
                  activeCard.status === 'blocked_lost'
                    ? 'bg-white/5 border-white/5 opacity-50'
                    : 'bg-white/10 border-white/15 active:bg-white/20'
                }`}
              >
                <KeyRound size={15} color="#FFFFFF" />
                <Text className="text-xs font-black text-white uppercase tracking-wider">
                  CHANGE PIN (CRD-3)
                </Text>
              </Pressable>

              {/* Report Lost (CRD-5) */}
              <Pressable
                onPress={() => setIsReportLostModalVisible(true)}
                disabled={activeCard.status === 'blocked_lost'}
                accessibilityRole="button"
                accessibilityLabel="Report card lost or stolen"
                className={`flex-1 py-3 px-3.5 rounded-xl border flex-row items-center justify-center gap-2 ${
                  activeCard.status === 'blocked_lost'
                    ? 'bg-white/5 border-white/5 opacity-50'
                    : 'bg-[#DC2626]/20 border-[#DC2626]/40 active:bg-[#DC2626]/30'
                }`}
              >
                <ShieldAlert size={15} color="#FCA5A5" />
                <Text className="text-xs font-black text-[#FCA5A5] uppercase tracking-wider">
                  REPORT LOST (CRD-5)
                </Text>
              </Pressable>
            </View>

            {/* Sleek Toggle Switches Card with Freeze & 3DS (Screen 13) */}
            <CardControlsCard
              card={activeCard}
              onToggleFreeze={handleToggleFreeze}
              onToggleEcommerce={handleToggleEcommerce}
              onToggleInternational={handleToggleInternational}
              disabled={isActionLoading}
            />

            {/* Daily Spending Limits Section with POS limit (Screen 13 / DI-18 / CRD-4) */}
            <SpendingLimitsCard
              controls={activeCard.controls}
              onOpenLimitEditor={() => setIsLimitModalVisible(true)}
              disabled={activeCard.status === 'blocked_lost'}
            />

            {/* Security Footnote (Screen 13 / AUTH-8) */}
            <View className="py-3 items-center justify-center flex-row gap-1.5 opacity-70 mb-6">
              <ShieldCheck size={13} color="#38BDF8" />
              <Text className="text-[11px] text-[#94A3B8]">
                Screenshot Protection Active (AUTH-8) · Instant processor sync
              </Text>
            </View>
          </>
        ) : (
          <View className="py-20 items-center justify-center">
            <Text className="text-sm font-bold text-white mb-1">
              No Debit Card Found
            </Text>
            <Text className="text-xs text-[#94A3B8]">
              Your card is being issued.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Freeze Confirmation Sheet (DI-18) */}
      {activeCard && (
        <FreezeConfirmSheet
          visible={isFreezeSheetVisible}
          last4={activeCard.last4}
          loading={isActionLoading}
          onClose={() => setIsFreezeSheetVisible(false)}
          onConfirmFreeze={handleConfirmFreeze}
        />
      )}

      {/* Daily Limits Editor Modal (CRD-4 / DI-18) */}
      {activeCard && (
        <LimitEditorModal
          visible={isLimitModalVisible}
          controls={activeCard.controls}
          loading={isActionLoading}
          onClose={() => setIsLimitModalVisible(false)}
          onSaveLimits={handleSaveLimits}
        />
      )}

      {/* Secure Processor PIN Session Modal (CRD-3) */}
      {activeCard && (
        <PinSessionModal
          visible={isPinModalVisible}
          last4={activeCard.last4}
          loading={isActionLoading}
          onClose={() => setIsPinModalVisible(false)}
          onLaunchSession={handleLaunchPinSession}
        />
      )}

      {/* Report Lost / Stolen Modal (CRD-5 / DI-18) */}
      {activeCard && (
        <ReportLostModal
          visible={isReportLostModalVisible}
          last4={activeCard.last4}
          loading={isActionLoading}
          onClose={() => setIsReportLostModalVisible(false)}
          onSubmitReport={handleSubmitReportLost}
        />
      )}
    </View>
  );
}
