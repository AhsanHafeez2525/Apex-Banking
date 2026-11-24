export interface Money {
  amount: string;
  currency: string;
}

export interface Counterparty {
  title: string;
  bankName?: string;
  maskedAccount: string;
}

export interface ParticipantMasked {
  name: string;
  maskedAccount: string;
}

export interface TransferQuote {
  amount: Money;
  fee: Money;
  totalDebit: Money;
  remainingDailyLimit: string;
  requiresOtpChallenge: boolean;
  coolingOffApplied: boolean;
  maxAllowedAmount?: string;
}

export interface Transfer {
  id: string;
  status: 'initiated' | 'pending' | 'completed' | 'failed' | 'reversed';
  rail: string;
  amount: Money;
  fee: Money;
  totalDebit: Money;
  counterparty: Counterparty;
  networkRef?: string;
  stan?: string;
  failureCode?: string;
  statusNote?: string;
  createdAt: string;
  completedAt?: string;
}

export interface TransferReceipt {
  paymentId: string;
  status: 'initiated' | 'pending' | 'completed' | 'failed' | 'reversed';
  amount: Money;
  fee: Money;
  totalDebit: Money;
  from: ParticipantMasked;
  to: Counterparty;
  rail: string;
  networkRef?: string;
  stan?: string;
  purpose: string;
  note?: string;
  createdAt: string;
  completedAt?: string;
  statusNote?: string | null;
  failureCode?: string | null;
}

export interface RailInfo {
  rail: string;
  name: string;
  enabled: boolean;
  fee: string;
  speed: string;
}

export interface PurposeCode {
  code: string;
  label: string;
  display: string;
}

export interface RailsData {
  rails: RailInfo[];
  purposeCodes: PurposeCode[];
}

export interface LimitItem {
  total: string;
  used: string;
  remaining: string;
  currency: string;
}

export interface LimitsData {
  daily: LimitItem;
  perTransaction: LimitItem;
  coolingOff: LimitItem;
  otpChallengeThreshold: string;
}

export interface CreateTransferPayload {
  fromAccountId: string;
  rail: 'own' | 'intra' | 'raast' | 'ibft';
  beneficiaryId?: string;
  toAccountId?: string;
  amount: Money;
  purposeCode: string;
  note?: string;
}
