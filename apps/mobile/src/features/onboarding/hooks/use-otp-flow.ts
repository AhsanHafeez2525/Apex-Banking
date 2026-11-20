import { useEffect, useState } from 'react';
import { onboardingApi } from '../api/onboarding-api';
import { OtpFlowState, OtpSession } from '../types';
import { ApiError } from '@/services/api-client';

export function useOtpFlow(
  initialPhone: string = '',
  initialChallengeId?: string,
  initialDebugCode?: string,
) {
  const [state, setState] = useState<OtpFlowState>(initialChallengeId ? 'awaitingCode' : 'idle');
  const [phone, setPhone] = useState(initialPhone);
  const [challengeId, setChallengeId] = useState<string | null>(initialChallengeId || null);
  const [debugCode, setDebugCode] = useState<string | null>(initialDebugCode || null);
  const [session, setSession] = useState<OtpSession>({
    phone: initialPhone,
    maskedPhone: maskPhoneNumber(initialPhone),
    expiresInSeconds: 120,
    resendCooldownSeconds: 60,
    attemptsRemaining: 3,
  });
  const [otpCode, setOtpCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync initial challenge and debug code from params if provided
  useEffect(() => {
    if (initialChallengeId) {
      setChallengeId(initialChallengeId);
      setState('awaitingCode');
    }
  }, [initialChallengeId]);

  useEffect(() => {
    if (initialDebugCode) {
      setDebugCode(initialDebugCode);
    }
  }, [initialDebugCode]);

  // Timer tick effect
  useEffect(() => {
    if (state !== 'awaitingCode' && state !== 'verifying') return;

    const interval = setInterval(() => {
      setSession((prev) => {
        const nextExpires = Math.max(0, prev.expiresInSeconds - 1);
        const nextResend = Math.max(0, prev.resendCooldownSeconds - 1);

        if (nextExpires === 0 && state === 'awaitingCode') {
          setState('expired');
        }

        return {
          ...prev,
          expiresInSeconds: nextExpires,
          resendCooldownSeconds: nextResend,
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [state]);

  const requestOtp = async (targetPhone: string): Promise<boolean> => {
    setState('sending');
    setPhone(targetPhone);
    setErrorMessage(null);

    try {
      const res = await onboardingApi.sendOtp(targetPhone, challengeId || undefined);
      setChallengeId(res.challengeId);
      if (res.debugCode) {
        setDebugCode(res.debugCode);
      }

      setSession({
        phone: targetPhone,
        maskedPhone: maskPhoneNumber(targetPhone),
        expiresInSeconds: res.expiresIn || 120,
        resendCooldownSeconds: res.resendAfter || 60,
        attemptsRemaining: 3,
      });

      setOtpCode('');
      setState('awaitingCode');
      return true;
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 429) {
        setState('locked');
        setErrorMessage(err.message || 'Phone is temporarily locked due to too many requests.');
      } else {
        setState('idle');
        setErrorMessage(err.message || 'Failed to send verification code. Please check your network.');
      }
      return false;
    }
  };

  const resendOtp = async (): Promise<boolean> => {
    if (session.resendCooldownSeconds > 0) return false;
    return requestOtp(phone);
  };

  const verifyOtp = async (code: string): Promise<{ success: boolean; next?: string }> => {
    if (!challengeId) {
      setErrorMessage('No active verification challenge found. Please request a new code.');
      return { success: false };
    }

    setState('verifying');
    setErrorMessage(null);

    try {
      const res = await onboardingApi.verifyOtp(challengeId, phone, code);
      setState('verified');
      return { success: true, next: res.next };
    } catch (err: any) {
      if (err instanceof ApiError) {
        if (err.status === 429) {
          setState('locked');
          setErrorMessage(err.message || 'Account locked due to consecutive wrong attempts.');
        } else if (err.status === 422) {
          setState('awaitingCode');
          const remaining = err.meta?.attemptsRemaining ?? Math.max(1, session.attemptsRemaining - 1);
          setSession((prev) => ({ ...prev, attemptsRemaining: remaining }));
          setErrorMessage(err.message || `Invalid code. ${remaining} attempt(s) remaining.`);
          setOtpCode('');
        } else {
          setState('awaitingCode');
          setErrorMessage(err.message || 'Verification failed. Please try again.');
        }
      } else {
        setState('awaitingCode');
        setErrorMessage(err.message || 'Network error during verification.');
      }
      return { success: false };
    }
  };

  const resetFlow = () => {
    setState('idle');
    setOtpCode('');
    setErrorMessage(null);
  };

  return {
    state,
    phone,
    challengeId,
    debugCode,
    session,
    otpCode,
    errorMessage,
    setOtpCode,
    requestOtp,
    resendOtp,
    verifyOtp,
    resetFlow,
  };
}

export function maskPhoneNumber(phone: string): string {
  // e.g. "3001234567" or "+923001234567" -> "+92 300 ••• 4567"
  const clean = phone.replace(/\D/g, '');
  const digits = clean.startsWith('92') ? clean.slice(2) : clean.startsWith('0') ? clean.slice(1) : clean;
  if (digits.length < 10) return '+92 ' + digits;
  const prefix = digits.slice(0, 3);
  const suffix = digits.slice(6, 10);
  return `+92 ${prefix} ••• ${suffix}`;
}
