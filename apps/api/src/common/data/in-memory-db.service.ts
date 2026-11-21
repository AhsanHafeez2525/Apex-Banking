import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

export interface StoredOtpChallenge {
  challengeId: string;
  phone: string;
  phoneHash: string;
  codeHmac: string;
  code: string; // Stored in dev/mock for easy inspection
  attempts: number;
  maxAttempts: number;
  expiresAt: number; // Unix timestamp ms
  resendAfter: number; // Unix timestamp ms
  purpose: 'onboarding' | 'device_change' | 'step_up';
  consents?: Array<{ type: string; version: string }>;
}

export interface StoredOnboardingSession {
  sessionId: string;
  phone: string;
  status: 'phone_verified' | 'kyc_started' | 'kyc_decided' | 'device_bound' | 'completed' | 'expired';
  onboardingToken: string;
  createdAt: Date;
  expiresAt: Date;
  kycCaseId?: string;
  customerId?: string;
  consents: Array<{ type: string; version: string }>;
}

export interface StoredKycCase {
  caseId: string;
  onboardingSessionId: string;
  status: 'started' | 'documents_submitted' | 'checks_running' | 'approved' | 'rejected' | 'manual_review' | 'pending_external';
  cnic?: string;
  name?: string;
  dob?: string;
  issueDate?: string;
  fatherName?: string;
  matchScore?: number;
  rejectionReason?: string;
  citizenData?: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoredDevice {
  deviceId: string;
  customerId?: string;
  platform: string;
  model: string;
  osVersion: string;
  appVersion: string;
  publicKey?: string;
  status: 'pending_pin' | 'active' | 'revoked';
  boundAt?: Date;
}

export interface StoredCustomer {
  id: string;
  phone: string;
  phoneHash: string;
  cnic: string;
  cnicHash: string;
  fullName: string;
  fatherName?: string;
  dob: string;
  pinHash?: string;
  status: 'pending_activation' | 'active' | 'suspended';
  failedPinAttempts: number;
  lockedUntil?: Date;
  accountId: string;
  iban: string;
  createdAt: Date;
}

export interface StoredAccount {
  id: string;
  customerId: string;
  productCode: string;
  name: string;
  maskedIban: string;
  fullIban: string;
  accountNumber: string;
  currency: string;
  status: 'active' | 'blocked' | 'dormant';
  availableBalance: string;
  ledgerBalance: string;
  asOf: string;
  outgoingBlocked: boolean;
  coolingOffUntil?: string | null;
}

export interface StoredTransaction {
  id: string;
  accountId: string;
  customerId: string;
  direction: 'credit' | 'debit';
  amount: string;
  currency: string;
  counterpartyName: string;
  counterpartyMasked?: string;
  consumerNumber?: string;
  bank?: string;
  description: string;
  rail: 'raast' | '1link' | '1bill' | 'internal';
  type: 'transfer' | 'bill' | 'card' | 'topup';
  categoryKey: string;
  categoryLabel: string;
  status: 'initiated' | 'pending' | 'completed' | 'failed' | 'reversed';
  occurredAt: string;
  postedAt: string;
  rrn?: string;
  stan?: string;
  receiptAvailable: boolean;
}

@Injectable()
export class InMemoryDbService {
  private otpChallenges = new Map<string, StoredOtpChallenge>();
  private phoneRateLimits = new Map<string, number[]>(); // Phone -> Array of timestamp ms
  private phoneLocks = new Map<string, number>(); // Phone -> lock expiry ms
  private onboardingSessions = new Map<string, StoredOnboardingSession>();
  private kycCases = new Map<string, StoredKycCase>();
  private devices = new Map<string, StoredDevice>();
  private customers = new Map<string, StoredCustomer>();
  private refreshTokens = new Map<string, { customerId: string; deviceId?: string; expiresAt: number }>();
  private accounts = new Map<string, StoredAccount>();
  private transactions: StoredTransaction[] = [];

  constructor() {
    this.seedDefaultAccountsAndTransactions();
  }

  private seedDefaultAccountsAndTransactions(): void {
    const defaultAccountId = 'acc-0193f-current';
    const defaultCustomerId = 'cust-hamza-01';

    const account: StoredAccount = {
      id: defaultAccountId,
      customerId: defaultCustomerId,
      productCode: 'CURRENT_PKR',
      name: 'Current Account',
      maskedIban: 'PK36 SCBL •• 6702',
      fullIban: 'PK36SCBL0000001123456702',
      accountNumber: '0000001123456702',
      currency: 'PKR',
      status: 'active',
      availableBalance: '1849250.00',
      ledgerBalance: '1899250.00',
      asOf: new Date().toISOString(),
      outgoingBlocked: false,
      coolingOffUntil: null,
    };
    this.accounts.set(defaultAccountId, account);

    this.transactions = [
      {
        id: 'txn-0193-lesco',
        accountId: defaultAccountId,
        customerId: defaultCustomerId,
        direction: 'debit',
        amount: '18450.00',
        currency: 'PKR',
        counterpartyName: 'LESCO Electricity Bill',
        consumerNumber: '0928104819400',
        description: '12 Nov 2026 · 1Bill Switch',
        rail: '1bill',
        type: 'bill',
        categoryKey: 'utilities',
        categoryLabel: 'Utilities',
        status: 'completed',
        occurredAt: '2026-11-12T11:15:00Z',
        postedAt: '2026-11-12T11:15:02Z',
        rrn: '602614857302',
        stan: '849102',
        receiptAvailable: true,
      },
      {
        id: 'txn-0193-salary',
        accountId: defaultAccountId,
        customerId: defaultCustomerId,
        direction: 'credit',
        amount: '350000.00',
        currency: 'PKR',
        counterpartyName: 'Salary Credit',
        counterpartyMasked: '•••• 1182',
        bank: 'Systems Ltd',
        description: '01 Nov 2026 · Systems Ltd',
        rail: 'raast',
        type: 'transfer',
        categoryKey: 'income_salary',
        categoryLabel: 'Salary',
        status: 'completed',
        occurredAt: '2026-11-01T09:00:00Z',
        postedAt: '2026-11-01T09:00:05Z',
        rrn: '602614857100',
        stan: '849100',
        receiptAvailable: true,
      },
      {
        id: 'txn-0193-alfatah',
        accountId: defaultAccountId,
        customerId: defaultCustomerId,
        direction: 'debit',
        amount: '14280.00',
        currency: 'PKR',
        counterpartyName: 'Al-Fatah Supermarket',
        description: '28 Oct 2026 · Card POS',
        rail: '1link',
        type: 'card',
        categoryKey: 'groceries',
        categoryLabel: 'Groceries',
        status: 'completed',
        occurredAt: '2026-10-28T16:20:00Z',
        postedAt: '2026-10-28T16:20:01Z',
        rrn: '602614856999',
        stan: '849099',
        receiptAvailable: true,
      },
      {
        id: 'txn-0193-topup',
        accountId: defaultAccountId,
        customerId: defaultCustomerId,
        direction: 'debit',
        amount: '1000.00',
        currency: 'PKR',
        counterpartyName: 'Jazz Prepaid Top-Up',
        description: '24 Oct 2026 · 1Bill Switch',
        rail: '1bill',
        type: 'topup',
        categoryKey: 'topup',
        categoryLabel: 'Top-Up',
        status: 'completed',
        occurredAt: '2026-10-24T12:00:00Z',
        postedAt: '2026-10-24T12:00:01Z',
        rrn: '602614856555',
        stan: '849055',
        receiptAvailable: true,
      },
    ];
  }

  // --- OTP Methods ---
  saveOtpChallenge(challenge: StoredOtpChallenge): void {
    this.otpChallenges.set(challenge.challengeId, challenge);
    
    // Record rate limit send timestamp
    const sends = this.phoneRateLimits.get(challenge.phone) || [];
    const oneHourAgo = Date.now() - 3600 * 1000;
    const recentSends = sends.filter((t) => t > oneHourAgo);
    recentSends.push(Date.now());
    this.phoneRateLimits.set(challenge.phone, recentSends);
  }

  getOtpChallenge(challengeId: string): StoredOtpChallenge | undefined {
    return this.otpChallenges.get(challengeId);
  }

  deleteOtpChallenge(challengeId: string): void {
    this.otpChallenges.delete(challengeId);
  }

  isPhoneLocked(phone: string): { locked: boolean; retryAfterSeconds: number } {
    const lockExpiry = this.phoneLocks.get(phone);
    if (!lockExpiry) return { locked: false, retryAfterSeconds: 0 };
    const now = Date.now();
    if (now >= lockExpiry) {
      this.phoneLocks.delete(phone);
      return { locked: false, retryAfterSeconds: 0 };
    }
    return { locked: true, retryAfterSeconds: Math.ceil((lockExpiry - now) / 1000) };
  }

  lockPhone(phone: string, durationSeconds: number = 900): void {
    this.phoneLocks.set(phone, Date.now() + durationSeconds * 1000);
  }

  getRecentSendCount(phone: string): number {
    const sends = this.phoneRateLimits.get(phone) || [];
    const oneHourAgo = Date.now() - 3600 * 1000;
    return sends.filter((t) => t > oneHourAgo).length;
  }

  // --- Onboarding Sessions ---
  saveOnboardingSession(session: StoredOnboardingSession): void {
    this.onboardingSessions.set(session.sessionId, session);
  }

  getOnboardingSession(sessionId: string): StoredOnboardingSession | undefined {
    return this.onboardingSessions.get(sessionId);
  }

  getOnboardingSessionByToken(token: string): StoredOnboardingSession | undefined {
    for (const session of this.onboardingSessions.values()) {
      if (session.onboardingToken === token) {
        return session;
      }
    }
    return undefined;
  }

  // --- KYC Cases ---
  saveKycCase(kycCase: StoredKycCase): void {
    this.kycCases.set(kycCase.caseId, kycCase);
  }

  getKycCase(caseId: string): StoredKycCase | undefined {
    return this.kycCases.get(caseId);
  }

  // --- Devices ---
  saveDevice(device: StoredDevice): void {
    this.devices.set(device.deviceId, device);
  }

  getDevice(deviceId: string): StoredDevice | undefined {
    return this.devices.get(deviceId);
  }

  // --- Customers ---
  saveCustomer(customer: StoredCustomer): void {
    this.customers.set(customer.id, customer);
  }

  getCustomerById(id: string): StoredCustomer | undefined {
    return this.customers.get(id);
  }

  getCustomerByPhone(phone: string): StoredCustomer | undefined {
    const cleanTarget = phone.replace(/\D/g, '');
    for (const c of this.customers.values()) {
      const cleanCustomer = c.phone.replace(/\D/g, '');
      if (
        c.phone === phone ||
        cleanCustomer === cleanTarget ||
        (cleanCustomer.endsWith(cleanTarget) && cleanTarget.length >= 9) ||
        (cleanTarget.endsWith(cleanCustomer) && cleanCustomer.length >= 9)
      ) {
        return c;
      }
    }
    return undefined;
  }

  getCustomerByCnic(cnic: string): StoredCustomer | undefined {
    const clean = cnic.replace(/\D/g, '');
    for (const c of this.customers.values()) {
      if (c.cnic.replace(/\D/g, '') === clean) return c;
    }
    return undefined;
  }

  // --- Refresh Tokens ---
  saveRefreshToken(token: string, customerId: string, deviceId?: string, ttlSeconds: number = 86400 * 30): void {
    this.refreshTokens.set(token, {
      customerId,
      deviceId,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  getRefreshToken(token: string): { customerId: string; deviceId?: string } | undefined {
    const record = this.refreshTokens.get(token);
    if (!record) return undefined;
    if (Date.now() > record.expiresAt) {
      this.refreshTokens.delete(token);
      return undefined;
    }
    return { customerId: record.customerId, deviceId: record.deviceId };
  }

  deleteRefreshToken(token: string): void {
    this.refreshTokens.delete(token);
  }

  // --- Accounts & Transactions (Module 05) ---
  getAllAccounts(): StoredAccount[] {
    return Array.from(this.accounts.values());
  }

  getAccountById(id: string): StoredAccount | undefined {
    return this.accounts.get(id);
  }

  saveAccount(account: StoredAccount): void {
    this.accounts.set(account.id, account);
  }

  getTransactions(accountId?: string, filters?: { q?: string; type?: string; limit?: number }): StoredTransaction[] {
    let result = this.transactions;
    if (accountId) {
      result = result.filter((t) => t.accountId === accountId);
    }
    if (filters?.type && filters.type !== 'all') {
      result = result.filter((t) => t.type === filters.type || t.direction === filters.type);
    }
    if (filters?.q) {
      const q = filters.q.toLowerCase();
      result = result.filter(
        (t) =>
          t.counterpartyName.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.categoryLabel.toLowerCase().includes(q),
      );
    }
    const limit = filters?.limit || 30;
    return result.slice(0, limit);
  }

  getTransactionById(id: string): StoredTransaction | undefined {
    return this.transactions.find((t) => t.id === id);
  }

  // Helpers
  hash(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }
}
