export type OtpFlowState =
  | 'idle'
  | 'sending'
  | 'awaitingCode'
  | 'verifying'
  | 'expired'
  | 'locked'
  | 'verified';

export interface PhoneFormState {
  rawNumber: string; // e.g. "3001234567"
  formattedNumber: string; // e.g. "300 123 4567"
  termsAccepted: boolean;
  nadraConsentAccepted: boolean;
  isValid: boolean;
}

export interface OtpSession {
  phone: string;
  maskedPhone: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
  attemptsRemaining: number;
}
