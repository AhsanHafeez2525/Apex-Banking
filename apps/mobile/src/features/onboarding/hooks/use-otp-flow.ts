import { useEffect, useState } from 'react';
import { OtpFlowState, OtpSession } from '../types';

export function useOtpFlow(initialPhone: string = '') {
  const [state, setState] = useState<OtpFlowState>('idle');
  const [phone, setPhone] = useState(initialPhone);
  const [session, setSession] = useState<OtpSession>({
    phone: initialPhone,
    maskedPhone: maskPhoneNumber(initialPhone),
    expiresInSeconds: 120,
    resendCooldownSeconds: 60,
    attemptsRemaining: 3,
  });
  const [otpCode, setOtpCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  const requestOtp = (targetPhone: string): Promise<boolean> => {
    setState('sending');
    setPhone(targetPhone);
    setErrorMessage(null);

    return new Promise((resolve) => {
      setTimeout(() => {
        setSession({
          phone: targetPhone,
          maskedPhone: maskPhoneNumber(targetPhone),
          expiresInSeconds: 120,
          resendCooldownSeconds: 60,
          attemptsRemaining: 3,
        });
        setOtpCode('');
        setState('awaitingCode');
        resolve(true);
      }, 700);
    });
  };

  const resendOtp = (): Promise<boolean> => {
    if (session.resendCooldownSeconds > 0) return Promise.resolve(false);
    return requestOtp(phone);
  };

  const verifyOtp = (code: string): Promise<boolean> => {
    setState('verifying');
    setErrorMessage(null);

    return new Promise((resolve) => {
      setTimeout(() => {
        // Mock verification: "000000" or wrong code test
        if (code === '000000' || code.endsWith('0')) {
          const remaining = session.attemptsRemaining - 1;
          setSession((prev) => ({ ...prev, attemptsRemaining: remaining }));

          if (remaining <= 0) {
            setState('locked');
            setErrorMessage('Too many failed attempts. Account locked for 15 minutes.');
            resolve(false);
          } else {
            setState('awaitingCode');
            setErrorMessage(`That code isn't right. ${remaining} ${remaining === 1 ? 'try' : 'tries'} left.`);
            setOtpCode('');
            resolve(false);
          }
        } else {
          // Success
          setState('verified');
          resolve(true);
        }
      }, 800);
    });
  };

  const resetFlow = () => {
    setState('idle');
    setOtpCode('');
    setErrorMessage(null);
  };

  return {
    state,
    phone,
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
  // e.g. "3001234567" -> "+92 300 ••• 4567"
  const clean = phone.replace(/\D/g, '');
  if (clean.length < 10) return '+92 ' + clean;
  const prefix = clean.slice(0, 3);
  const suffix = clean.slice(6, 10);
  return `+92 ${prefix} ••• ${suffix}`;
}
