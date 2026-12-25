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

export interface StoredStatement {
  id: string;
  accountId: string;
  customerId: string;
  month: string; // YYYY-MM
  periodStart: string; // YYYY-MM-DD
  periodEnd: string; // YYYY-MM-DD
  isPartial: boolean;
  status: 'queued' | 'generating' | 'ready' | 'failed' | 'expired';
  attempts: number;
  s3Key?: string;
  sha256?: string;
  sizeBytes?: number;
  openingBalance: string;
  closingBalance: string;
  totalCredits: string;
  totalDebits: string;
  currency: string;
  failureCode?: string;
  generatedAt?: string;
  createdAt: string;
  downloadUrl?: string;
  downloadUrlExpiresAt?: string;
}

export interface StoredBank {
  code: string;
  name: string;
  imd: string;
  rails: string[];
  active: boolean;
}

export interface StoredBeneficiary {
  id: string;
  customerId: string;
  rail: 'intra' | 'raast' | 'ibft';
  accountOrRaastId: string;
  accountHash: string;
  maskedAccount: string;
  bankCode?: string;
  bankName?: string;
  title: string;
  nickname: string;
  status: 'cooling' | 'active';
  coolingUntil?: string;
  coolingLimit?: { amount: string; currency: string };
  lastUsedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface StoredTitleFetch {
  titleFetchId: string;
  titleToken: string;
  rail: 'intra' | 'raast' | 'ibft';
  accountOrRaastId: string;
  maskedAccount: string;
  bankCode?: string;
  bankName?: string;
  title: string;
  nameMatch: 'match' | 'partial' | 'mismatch' | 'not_checked';
  expiresAt: string;
  createdAt: string;
}

export interface StoredLimitRule {
  dailyLimitTotal: string;
  dailyLimitUsed: string;
  dailyLimitRemaining: string;
  perTxLimit: string;
  coolingOffLimit: string;
  coolingOffHours: number;
  otpThreshold: string;
  currency: string;
}

export interface StoredTransfer {
  id: string;
  customerId: string;
  fromAccountId: string;
  rail: 'own' | 'intra' | 'raast' | 'ibft';
  amount: { amount: string; currency: string };
  fee: { amount: string; currency: string };
  totalDebit: { amount: string; currency: string };
  status: 'initiated' | 'pending' | 'completed' | 'failed' | 'reversed';
  beneficiaryId?: string;
  toAccountId?: string;
  counterparty: {
    title: string;
    bankName?: string;
    maskedAccount: string;
  };
  purposeCode: string;
  purposeLabel?: string;
  note?: string;
  networkRef?: string;
  stan?: string;
  failureCode?: string;
  statusNote?: string;
  idempotencyKey: string;
  requestHash: string;
  createdAt: string;
  completedAt?: string;
}

export interface StoredIdempotencyRecord {
  idempotencyKey: string;
  customerId: string;
  requestHash: string;
  response: any;
  createdAt: number;
}

export interface StoredBillerCategory {
  id: string;
  name: string;
  iconKey: string;
  order: number;
}

export interface StoredBiller {
  id: string;
  aggregatorCode: string;
  name: string;
  fullName: string;
  category: 'electricity' | 'gas' | 'water' | 'internet' | 'telephone' | 'mobile_topup' | 'education' | 'government' | 'other';
  consumerNoLabel: string;
  consumerNoHint: string;
  consumerNoPattern: string;
  partialAllowed: boolean;
  minAmount?: string;
  maxAmount?: string;
  logoKey?: string;
  status: 'active' | 'inactive';
  serviceStatus: 'nominal' | 'degraded';
  syncedAt: string;
}

export interface StoredBillInquiry {
  id: string; // inquiryRef
  customerId: string;
  billerId: string;
  consumerNo: string;
  consumerNoMasked: string;
  customerName: string;
  aggregatorRef: string;
  status: 'unpaid' | 'paid' | 'overdue' | 'partially_paid';
  amountDue: { amount: string; currency: string };
  amountAfterDue: { amount: string; currency: string };
  dueDate: string;
  billingMonth: string;
  partialAllowed: boolean;
  usedPaymentId?: string;
  expiresAt: string;
  createdAt: string;
}

export interface StoredBillPayment {
  id: string; // paymentId
  customerId: string;
  billerId: string;
  inquiryRef: string;
  fromAccountId: string;
  amount: { amount: string; currency: string };
  fee: { amount: string; currency: string };
  totalDebit: { amount: string; currency: string };
  consumerNo: string;
  consumerNoMasked: string;
  customerName: string;
  aggregatorRef: string;
  stan: string;
  status: 'initiated' | 'pending' | 'completed' | 'failed';
  failureReason?: string;
  idempotencyKey: string;
  requestHash: string;
  createdAt: string;
  completedAt?: string;
}

export interface StoredTopup {
  id: string;
  customerId: string;
  billerId: string;
  operatorName: string;
  msisdn: string;
  fromAccountId: string;
  amount: { amount: string; currency: string };
  fee: { amount: string; currency: string };
  totalDebit: { amount: string; currency: string };
  aggregatorRef: string;
  stan: string;
  status: 'initiated' | 'pending' | 'completed' | 'failed';
  failureReason?: string;
  idempotencyKey: string;
  requestHash: string;
  createdAt: string;
  completedAt?: string;
}

export interface StoredSavedBiller {
  id: string;
  customerId: string;
  billerId: string;
  consumerNo: string;
  consumerNoMasked: string;
  nickname: string;
  lastPaidAt?: string;
  lastAmount?: string;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredCardControls {
  ecommerce: boolean;
  international: boolean;
  limits: {
    atm: { amount: { amount: string; currency: string }; max: { amount: string; currency: string } };
    pos: { amount: { amount: string; currency: string }; max: { amount: string; currency: string } };
    ecommerce: { amount: { amount: string; currency: string }; max: { amount: string; currency: string } };
  };
}

export interface StoredCardReplacement {
  reference: string;
  reason: 'lost' | 'stolen' | 'damaged';
  status: 'requested' | 'in_production' | 'dispatched' | 'delivered';
  etaDays: number;
  deliveryAddress?: string;
  createdAt: string;
}

// ==========================================
// Insights Interfaces
// ==========================================
export interface StoredInsightCategory {
  key: string;
  label: string;
  iconKey: string;
  color: string;
}

export interface StoredCategoryBreakdown {
  key: string;
  label: string;
  amount: { amount: string; currency: string };
  share: string;
  count: number;
  color: string;
}

export interface StoredMonthlyRollup {
  month: string; // YYYY-MM
  currency: string;
  totalSpent: { amount: string; currency: string };
  totalIn: { amount: string; currency: string };
  net: { amount: string; currency: string };
  previousMonthSpent: { amount: string; currency: string };
  changePct: string;
  categories: StoredCategoryBreakdown[];
  generatedAt: string;
}

// ==========================================
// Notifications Interfaces
// ==========================================
export interface StoredNotification {
  id: string;
  customerId: string;
  type: string;
  category: 'transaction' | 'security' | 'info';
  title: string;
  body: string;
  deepLink?: string;
  readAt?: string | null;
  createdAt: string;
}

export interface StoredPushToken {
  id: string;
  customerId: string;
  deviceId: string;
  token: string;
  provider: 'expo' | 'fcm' | 'apns';
  platform: 'ios' | 'android';
  appVersion: string;
  status: 'active' | 'invalid';
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// Support Interfaces
// ==========================================
export interface StoredFaqCategory {
  id: string;
  name: string;
  iconKey: string;
  position: number;
}

export interface StoredFaq {
  id: string;
  categoryId: string;
  question: string;
  answerMd: string;
  locale: string;
  status: 'draft' | 'published' | 'archived';
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoredComplaintCategory {
  id: string;
  name: string;
  slaBusinessDays: number;
  active: boolean;
}

export interface StoredComplaintEvent {
  id: string;
  complaintId: string;
  type: 'submitted' | 'in_progress' | 'staff_message' | 'customer_message' | 'resolved' | 'reopened' | 'closed';
  actorType: 'customer' | 'staff' | 'system';
  actorId?: string;
  body?: string;
  at: string;
}

export interface StoredComplaint {
  id: string;
  ticketNo: string;
  customerId: string;
  categoryId: string;
  categoryName: string;
  subject: string;
  description: string;
  transactionId?: string;
  status: 'submitted' | 'in_progress' | 'awaiting_customer' | 'resolved' | 'reopened' | 'closed';
  assigneeId?: string;
  slaDueAt: string;
  resolvedAt?: string;
  events: StoredComplaintEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredBranch {
  id: string;
  type: 'branch' | 'atm';
  name: string;
  address: string;
  city: string;
  location: { lat: number; lng: number };
  openingHours: string;
  is24x7: boolean;
  services: string[];
  status: 'active' | 'maintenance';
}

// ==========================================
// Back-Office Admin Interfaces
// ==========================================
export interface StoredStaffUser {
  id: string;
  displayName: string;
  email: string;
  roles: Array<'support' | 'operations' | 'compliance' | 'admin'>;
  status: 'active' | 'disabled';
  lastLoginAt?: string;
}

export interface StoredApproval {
  id: string;
  actionType: 'account.block' | 'account.unblock' | 'limit.change' | 'kyc.override' | 'payment.reversal';
  targetType: string;
  targetId: string;
  payload: Record<string, any>;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'executed';
  makerId: string;
  makerName: string;
  checkerId?: string;
  checkerName?: string;
  decisionNote?: string;
  createdAt: string;
  expiresAt: string;
  decidedAt?: string;
}

export interface StoredMonitoringAlert {
  id: string;
  ruleCode: string;
  ruleName: string;
  severity: 'low' | 'medium' | 'high';
  customerId: string;
  customerName: string;
  paymentIds: string[];
  details: Record<string, any>;
  status: 'open' | 'assigned' | 'closed_legitimate' | 'closed_false_positive' | 'escalated';
  assigneeId?: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredAuditLog {
  id: string;
  actorType: 'customer' | 'staff' | 'system';
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  ip?: string;
  data: Record<string, any>;
  createdAt: string;
}

export interface StoredCard {
  id: string;
  accountId: string;
  customerId: string;
  issuerToken: string;
  last4: string;
  expiryMonth: number;
  expiryYear: number;
  embossedName: string;
  network: '1LINK' | 'PAYPAK' | 'VISA' | 'MASTERCARD';
  product: 'debit_titanium' | 'debit_classic';
  status: 'inactive' | 'active' | 'frozen' | 'blocked_lost' | 'expired';
  pendingOperation: string | null;
  controls: StoredCardControls;
  replacement: StoredCardReplacement | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredPinSession {
  cardId: string;
  sessionUrl: string;
  sessionToken: string;
  expiresAt: string;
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
  private statements = new Map<string, StoredStatement>();
  private banks = new Map<string, StoredBank>();
  private beneficiaries = new Map<string, StoredBeneficiary>();
  private titleFetches = new Map<string, StoredTitleFetch>();
  private transfers = new Map<string, StoredTransfer>();
  private idempotencyRecords = new Map<string, StoredIdempotencyRecord>();
  private customerLimits = new Map<string, StoredLimitRule>();
  private stepUpChallenges = new Map<string, { challengeId: string; purpose: string; code: string; attempts: number; verified: boolean; expiresAt: number }>();
  private billerCategories = new Map<string, StoredBillerCategory>();
  private billers = new Map<string, StoredBiller>();
  private billInquiries = new Map<string, StoredBillInquiry>();
  private billPayments = new Map<string, StoredBillPayment>();
  private topups = new Map<string, StoredTopup>();
  private savedBillers = new Map<string, StoredSavedBiller>();
  private cards = new Map<string, StoredCard>();
  private pinSessions = new Map<string, StoredPinSession>();
  private insightCategories = new Map<string, StoredInsightCategory>();
  private monthlyRollups = new Map<string, StoredMonthlyRollup>();
  private merchantCategoryOverrides = new Map<string, string>();
  private notifications = new Map<string, StoredNotification>();
  private pushTokens = new Map<string, StoredPushToken>();
  private faqCategories = new Map<string, StoredFaqCategory>();
  private faqs = new Map<string, StoredFaq>();
  private complaintCategories = new Map<string, StoredComplaintCategory>();
  private complaints = new Map<string, StoredComplaint>();
  private branches = new Map<string, StoredBranch>();
  private staffUsers = new Map<string, StoredStaffUser>();
  private approvals = new Map<string, StoredApproval>();
  private monitoringAlerts = new Map<string, StoredMonitoringAlert>();
  private auditLogs: StoredAuditLog[] = [];

  constructor() {
    this.seedDefaultAccountsAndTransactions();
    this.seedDefaultBanks();
    this.seedDefaultBeneficiaries();
    this.seedDefaultLimits();
    this.seedDefaultBillers();
    this.seedDefaultSavedBillers();
    this.seedDefaultCards();
    this.seedDefaultInsights();
    this.seedDefaultNotifications();
    this.seedDefaultSupport();
    this.seedDefaultAdmin();
  }

  private seedDefaultAccountsAndTransactions(): void {
    const defaultAccountId = 'acc-0193f-current';
    const defaultCustomerId = 'cust-hamza-01';

    const customer: StoredCustomer = {
      id: defaultCustomerId,
      phone: '+92 300 1234567',
      phoneHash: 'hash-03001234567',
      cnic: '35201-1234567-9',
      cnicHash: 'hash-3520112345679',
      fullName: 'Muhammad Hamza',
      dob: '1995-05-14',
      status: 'active',
      failedPinAttempts: 0,
      accountId: defaultAccountId,
      iban: 'PK36SCBL0000001123456702',
      createdAt: new Date('2026-01-01T00:00:00Z'),
    };
    this.customers.set(defaultCustomerId, customer);

    const account: StoredAccount = {
      id: defaultAccountId,
      customerId: defaultCustomerId,
      productCode: 'CURRENT_PKR',
      name: 'Current Account',
      maskedIban: 'PK36 SCBL •••• 6702',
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

  // --- Statements (Module 06) ---
  getAllStatements(accountId: string): StoredStatement[] {
    return Array.from(this.statements.values())
      .filter((s) => s.accountId === accountId)
      .sort((a, b) => b.month.localeCompare(a.month));
  }

  getStatementById(id: string): StoredStatement | undefined {
    return this.statements.get(id);
  }

  findStatementByMonth(accountId: string, month: string): StoredStatement | undefined {
    return Array.from(this.statements.values()).find(
      (s) => s.accountId === accountId && s.month === month,
    );
  }

  saveStatement(statement: StoredStatement): void {
    this.statements.set(statement.id, statement);
  }

  // --- Seed Data for Banks, Beneficiaries & Limits ---
  private seedDefaultBanks(): void {
    const defaultBanks: StoredBank[] = [
      { code: 'HBL', name: 'Habib Bank Limited', imd: '588974', rails: ['raast', 'ibft'], active: true },
      { code: 'MEZN', name: 'Meezan Bank Limited', imd: '589333', rails: ['raast', 'ibft'], active: true },
      { code: 'SCBL', name: 'Standard Chartered Bank', imd: '588975', rails: ['raast', 'ibft'], active: true },
      { code: 'BAHL', name: 'Bank AL Habib Limited', imd: '589222', rails: ['raast', 'ibft'], active: true },
      { code: 'UBL', name: 'United Bank Limited', imd: '589111', rails: ['raast', 'ibft'], active: true },
      { code: 'MCB', name: 'MCB Bank Limited', imd: '589000', rails: ['raast', 'ibft'], active: true },
      { code: 'BAFL', name: 'Bank Alfalah Limited', imd: '589444', rails: ['raast', 'ibft'], active: true },
      { code: 'APEX', name: 'Apex Partner Bank', imd: '588999', rails: ['intra', 'raast', 'ibft'], active: true },
    ];
    for (const bank of defaultBanks) {
      this.banks.set(bank.code, bank);
    }
  }

  private seedDefaultBeneficiaries(): void {
    const defaultCustomerId = 'cust-hamza-01';

    // 1. Usman Khan (Screen 09, cooling-off payee)
    const b1: StoredBeneficiary = {
      id: 'ben-0193-usman',
      customerId: defaultCustomerId,
      rail: 'raast',
      accountOrRaastId: '03009876543',
      accountHash: this.hash('03009876543'),
      maskedAccount: '0300 •••• 543',
      bankCode: 'HBL',
      bankName: 'Habib Bank Limited',
      title: 'MUHAMMAD USMAN KHAN',
      nickname: 'Usman Khan',
      status: 'cooling',
      coolingUntil: new Date(Date.now() + 5 * 3600 * 1000).toISOString(), // 5 hours remaining
      coolingLimit: { amount: '25000.00', currency: 'PKR' },
      lastUsedAt: null,
      createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
    };

    // 2. Fatima Zahra (IBFT active payee)
    const b2: StoredBeneficiary = {
      id: 'ben-0193-fatima',
      customerId: defaultCustomerId,
      rail: 'ibft',
      accountOrRaastId: 'PK36SCBL0000001123458912',
      accountHash: this.hash('PK36SCBL0000001123458912'),
      maskedAccount: 'PK36 •••• •••• 8912',
      bankCode: 'SCBL',
      bankName: 'Standard Chartered Bank',
      title: 'FATIMA ZAHRA',
      nickname: 'Fatima SCB',
      status: 'active',
      coolingUntil: undefined,
      lastUsedAt: '2026-11-18T14:20:00Z',
      createdAt: '2026-10-15T10:00:00Z',
      updatedAt: '2026-10-15T10:00:00Z',
    };

    // 3. Ali Raza (Raast active payee)
    const b3: StoredBeneficiary = {
      id: 'ben-0193-ali',
      customerId: defaultCustomerId,
      rail: 'raast',
      accountOrRaastId: '03211234567',
      accountHash: this.hash('03211234567'),
      maskedAccount: '0321 •••• 567',
      bankCode: 'MEZN',
      bankName: 'Meezan Bank Limited',
      title: 'ALI RAZA',
      nickname: 'Ali Bhai',
      status: 'active',
      coolingUntil: undefined,
      lastUsedAt: '2026-11-10T12:00:00Z',
      createdAt: '2026-09-01T08:30:00Z',
      updatedAt: '2026-09-01T08:30:00Z',
    };

    this.beneficiaries.set(b1.id, b1);
    this.beneficiaries.set(b2.id, b2);
    this.beneficiaries.set(b3.id, b3);
  }

  private seedDefaultLimits(): void {
    const defaultCustomerId = 'cust-hamza-01';
    const limitRule: StoredLimitRule = {
      dailyLimitTotal: '500000.00',
      dailyLimitUsed: '120000.00',
      dailyLimitRemaining: '380000.00',
      perTxLimit: '200000.00',
      coolingOffLimit: '25000.00',
      coolingOffHours: 6,
      otpThreshold: '100000.00',
      currency: 'PKR',
    };
    this.customerLimits.set(defaultCustomerId, limitRule);
  }

  // --- Banks ---
  getBanks(): StoredBank[] {
    return Array.from(this.banks.values()).filter((b) => b.active);
  }

  getBankByCode(code: string): StoredBank | undefined {
    return this.banks.get(code.toUpperCase());
  }

  // --- Title Fetch ---
  saveTitleFetch(record: StoredTitleFetch): void {
    this.titleFetches.set(record.titleFetchId, record);
    this.titleFetches.set(record.titleToken, record);
  }

  getTitleFetch(idOrToken: string): StoredTitleFetch | undefined {
    return this.titleFetches.get(idOrToken);
  }

  // --- Beneficiaries (Module 07) ---
  getBeneficiaries(
    customerId: string = 'cust-hamza-01',
    filters?: { rail?: string; q?: string },
  ): StoredBeneficiary[] {
    let result = Array.from(this.beneficiaries.values()).filter(
      (b) => b.customerId === customerId && !b.deletedAt,
    );

    if (filters?.rail && filters.rail !== 'all') {
      result = result.filter((b) => b.rail === filters.rail);
    }

    if (filters?.q) {
      const q = filters.q.toLowerCase().trim();
      result = result.filter(
        (b) =>
          b.nickname.toLowerCase().includes(q) ||
          b.title.toLowerCase().includes(q) ||
          (b.bankName && b.bankName.toLowerCase().includes(q)) ||
          b.maskedAccount.includes(q),
      );
    }

    // Sort by lastUsedAt DESC NULLS LAST, createdAt DESC
    return result.sort((a, b) => {
      if (a.lastUsedAt && b.lastUsedAt) {
        return b.lastUsedAt.localeCompare(a.lastUsedAt);
      }
      if (a.lastUsedAt) return -1;
      if (b.lastUsedAt) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  getBeneficiaryById(id: string): StoredBeneficiary | undefined {
    const b = this.beneficiaries.get(id);
    if (!b || b.deletedAt) return undefined;
    return b;
  }

  findBeneficiaryByAccount(customerId: string, rail: string, accountHash: string): StoredBeneficiary | undefined {
    for (const b of this.beneficiaries.values()) {
      if (b.customerId === customerId && b.rail === rail && b.accountHash === accountHash && !b.deletedAt) {
        return b;
      }
    }
    return undefined;
  }

  saveBeneficiary(beneficiary: StoredBeneficiary): void {
    this.beneficiaries.set(beneficiary.id, beneficiary);
  }

  updateBeneficiaryNickname(id: string, nickname: string): StoredBeneficiary | undefined {
    const b = this.beneficiaries.get(id);
    if (!b || b.deletedAt) return undefined;
    b.nickname = nickname.trim();
    b.updatedAt = new Date().toISOString();
    this.beneficiaries.set(id, b);
    return b;
  }

  deleteBeneficiary(id: string): boolean {
    const b = this.beneficiaries.get(id);
    if (!b || b.deletedAt) return false;
    b.deletedAt = new Date().toISOString();
    b.updatedAt = new Date().toISOString();
    this.beneficiaries.set(id, b);
    return true;
  }

  markBeneficiaryUsed(id: string): void {
    const b = this.beneficiaries.get(id);
    if (b) {
      b.lastUsedAt = new Date().toISOString();
      b.updatedAt = new Date().toISOString();
      this.beneficiaries.set(id, b);
    }
  }

  // --- Limits Engine (Module 08 / DI-14 / DI-32) ---
  getLimits(customerId: string = 'cust-hamza-01'): StoredLimitRule {
    let limits = this.customerLimits.get(customerId);
    if (!limits) {
      this.seedDefaultLimits();
      limits = this.customerLimits.get(customerId)!;
    }
    return limits;
  }

  consumeDailyLimit(customerId: string, amount: number): boolean {
    const limits = this.getLimits(customerId);
    const remaining = parseFloat(limits.dailyLimitRemaining);
    if (amount > remaining) return false;

    const newUsed = (parseFloat(limits.dailyLimitUsed) + amount).toFixed(2);
    const newRemaining = (remaining - amount).toFixed(2);

    limits.dailyLimitUsed = newUsed;
    limits.dailyLimitRemaining = newRemaining;
    this.customerLimits.set(customerId, limits);
    return true;
  }

  // --- Transfers & Receipts (Module 08) ---
  saveTransfer(transfer: StoredTransfer): void {
    this.transfers.set(transfer.id, transfer);
    // Also record as a transaction in account history
    const isCompleted = transfer.status === 'completed';
    const txn: StoredTransaction = {
      id: `txn-${transfer.id.replace('trf-', '')}`,
      accountId: transfer.fromAccountId,
      customerId: transfer.customerId,
      direction: 'debit',
      amount: transfer.totalDebit.amount,
      currency: transfer.totalDebit.currency,
      counterpartyName: transfer.counterparty.title,
      counterpartyMasked: transfer.counterparty.maskedAccount,
      bank: transfer.counterparty.bankName,
      description: `Transfer via ${transfer.rail.toUpperCase()} · ${transfer.purposeLabel || 'Personal'}`,
      rail: transfer.rail === 'ibft' ? '1link' : (transfer.rail as any),
      type: 'transfer',
      categoryKey: 'transfers',
      categoryLabel: 'Transfers',
      status: transfer.status,
      occurredAt: transfer.createdAt,
      postedAt: transfer.completedAt || transfer.createdAt,
      rrn: transfer.networkRef,
      stan: transfer.stan,
      receiptAvailable: true,
    };
    this.transactions.unshift(txn);
  }

  getTransferById(id: string): StoredTransfer | undefined {
    return this.transfers.get(id);
  }

  getTransferByIdempotencyKey(customerId: string, idempotencyKey: string): StoredTransfer | undefined {
    for (const t of this.transfers.values()) {
      if (t.customerId === customerId && t.idempotencyKey === idempotencyKey) {
        return t;
      }
    }
    return undefined;
  }

  // --- Step-Up Challenges ---
  createStepUpChallenge(purpose: string = 'transfer_step_up'): { challengeId: string; code: string } {
    const challengeId = `ch_${crypto.randomUUID()}`;
    const code = '123456'; // Default mock SMS OTP
    this.stepUpChallenges.set(challengeId, {
      challengeId,
      purpose,
      code,
      attempts: 0,
      verified: false,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });
    return { challengeId, code };
  }

  verifyStepUpChallenge(challengeId: string, code: string): { valid: boolean; error?: string } {
    const ch = this.stepUpChallenges.get(challengeId);
    if (!ch) return { valid: false, error: 'CHALLENGE_NOT_FOUND' };
    if (Date.now() > ch.expiresAt) return { valid: false, error: 'CHALLENGE_EXPIRED' };
    if (ch.attempts >= 3) return { valid: false, error: 'CHALLENGE_LOCKED' };

    ch.attempts++;
    if (ch.code !== code) {
      return { valid: false, error: 'OTP_INVALID' };
    }

    ch.verified = true;
    return { valid: true };
  }

  isStepUpChallengeVerified(challengeId: string): boolean {
    const ch = this.stepUpChallenges.get(challengeId);
    return !!(ch && ch.verified && Date.now() <= ch.expiresAt);
  }

  // --- Idempotency ---
  saveIdempotencyRecord(key: string, customerId: string, requestHash: string, response: any): void {
    const fullKey = `${customerId}:${key}`;
    this.idempotencyRecords.set(fullKey, {
      idempotencyKey: key,
      customerId,
      requestHash,
      response,
      createdAt: Date.now(),
    });
  }

  getIdempotencyRecord(key: string, customerId: string): StoredIdempotencyRecord | undefined {
    return this.idempotencyRecords.get(`${customerId}:${key}`);
  }

  // Helpers
  hash(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }

  // --- Bills & Top-up Seeding & Methods (Module 09 / BIL-1 to BIL-4 / DI-17) ---
  private seedDefaultBillers(): void {
    const categories: StoredBillerCategory[] = [
      { id: 'electricity', name: 'Electricity', iconKey: 'zap', order: 1 },
      { id: 'gas', name: 'Gas', iconKey: 'flame', order: 2 },
      { id: 'water', name: 'Water', iconKey: 'droplet', order: 3 },
      { id: 'internet', name: 'Internet', iconKey: 'wifi', order: 4 },
      { id: 'telephone', name: 'Telephone & Postpaid', iconKey: 'phone', order: 5 },
      { id: 'mobile_topup', name: 'Mobile Top-Up', iconKey: 'smartphone', order: 6 },
      { id: 'education', name: 'Education & Fee', iconKey: 'graduation-cap', order: 7 },
      { id: 'government', name: 'Govt & Taxes', iconKey: 'landmark', order: 8 },
      { id: 'other', name: 'Other', iconKey: 'grid', order: 9 },
    ];
    categories.forEach((c) => this.billerCategories.set(c.id, c));

    const billers: StoredBiller[] = [
      {
        id: 'biller-lesco',
        aggregatorCode: 'LESCO-01',
        name: 'LESCO',
        fullName: 'Lahore Electric Supply Company',
        category: 'electricity',
        consumerNoLabel: 'Consumer Number (14 digits)',
        consumerNoHint: '14 digits, top-left of your bill',
        consumerNoPattern: '^[0-9]{11,15}$',
        partialAllowed: false,
        logoKey: 'lesco',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-kelectric',
        aggregatorCode: 'KE-01',
        name: 'K-Electric',
        fullName: 'K-Electric Karachi',
        category: 'electricity',
        consumerNoLabel: 'Account Number (13 digits)',
        consumerNoHint: '13 digits from your electricity bill',
        consumerNoPattern: '^[0-9]{13}$',
        partialAllowed: false,
        logoKey: 'kelectric',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-iesco',
        aggregatorCode: 'IESCO-01',
        name: 'IESCO',
        fullName: 'Islamabad Electric Supply Company',
        category: 'electricity',
        consumerNoLabel: 'Reference Number (14 digits)',
        consumerNoHint: '14-digit reference number',
        consumerNoPattern: '^[0-9]{14}$',
        partialAllowed: false,
        logoKey: 'iesco',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-sngpl',
        aggregatorCode: 'SNGPL-01',
        name: 'SNGPL',
        fullName: 'Sui Northern Gas Pipelines Limited',
        category: 'gas',
        consumerNoLabel: 'Consumer ID (11 digits)',
        consumerNoHint: '11 digits on gas bill',
        consumerNoPattern: '^[0-9]{11,15}$',
        partialAllowed: false,
        logoKey: 'sngpl',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-ssgc',
        aggregatorCode: 'SSGC-01',
        name: 'SSGC',
        fullName: 'Sui Southern Gas Company',
        category: 'gas',
        consumerNoLabel: 'Customer Number (10 digits)',
        consumerNoHint: '10 digits printed on bill',
        consumerNoPattern: '^[0-9]{10,15}$',
        partialAllowed: false,
        logoKey: 'ssgc',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-wasa',
        aggregatorCode: 'WASA-01',
        name: 'WASA Lahore',
        fullName: 'Water and Sanitation Agency Lahore',
        category: 'water',
        consumerNoLabel: 'Consumer Number (8-10 digits)',
        consumerNoHint: '8 to 10 digits from water bill',
        consumerNoPattern: '^[0-9]{8,10}$',
        partialAllowed: false,
        logoKey: 'wasa',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-nayatel',
        aggregatorCode: 'NYT-01',
        name: 'Nayatel',
        fullName: 'Nayatel Fiber Broadband',
        category: 'internet',
        consumerNoLabel: 'User ID / Account #',
        consumerNoHint: '6-12 character user ID',
        consumerNoPattern: '^[A-Za-z0-9]{6,12}$',
        partialAllowed: false,
        logoKey: 'nayatel',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-ptcl',
        aggregatorCode: 'PTCL-01',
        name: 'PTCL',
        fullName: 'PTCL Broadband & Landline',
        category: 'telephone',
        consumerNoLabel: 'Account ID (10 digits)',
        consumerNoHint: '10-digit account ID from bill',
        consumerNoPattern: '^[0-9]{10}$',
        partialAllowed: false,
        logoKey: 'ptcl',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-jazz',
        aggregatorCode: 'JAZZ-TOPUP',
        name: 'Jazz',
        fullName: 'Jazz Prepaid',
        category: 'mobile_topup',
        consumerNoLabel: 'Mobile Number',
        consumerNoHint: '0300-XXXXXXX (11 digits)',
        consumerNoPattern: '^03[0-4][0-9]{8}$',
        partialAllowed: false,
        minAmount: '100.00',
        maxAmount: '10000.00',
        logoKey: 'jazz',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-telenor',
        aggregatorCode: 'TELENOR-TOPUP',
        name: 'Telenor',
        fullName: 'Telenor Prepaid',
        category: 'mobile_topup',
        consumerNoLabel: 'Mobile Number',
        consumerNoHint: '0340-XXXXXXX (11 digits)',
        consumerNoPattern: '^034[0-9]{8}$',
        partialAllowed: false,
        minAmount: '100.00',
        maxAmount: '10000.00',
        logoKey: 'telenor',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-zong',
        aggregatorCode: 'ZONG-TOPUP',
        name: 'Zong',
        fullName: 'Zong 4G Prepaid',
        category: 'mobile_topup',
        consumerNoLabel: 'Mobile Number',
        consumerNoHint: '0310-XXXXXXX (11 digits)',
        consumerNoPattern: '^031[0-9]{8}$',
        partialAllowed: false,
        minAmount: '100.00',
        maxAmount: '10000.00',
        logoKey: 'zong',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-ufone',
        aggregatorCode: 'UFONE-TOPUP',
        name: 'Ufone',
        fullName: 'Ufone 4G Prepaid',
        category: 'mobile_topup',
        consumerNoLabel: 'Mobile Number',
        consumerNoHint: '0330-XXXXXXX (11 digits)',
        consumerNoPattern: '^033[0-9]{8}$',
        partialAllowed: false,
        minAmount: '100.00',
        maxAmount: '10000.00',
        logoKey: 'ufone',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-onic',
        aggregatorCode: 'ONIC-TOPUP',
        name: 'Onic',
        fullName: 'Onic Digital Pakistan',
        category: 'mobile_topup',
        consumerNoLabel: 'Mobile Number',
        consumerNoHint: '0339-XXXXXXX (11 digits)',
        consumerNoPattern: '^03[0-9]{9}$',
        partialAllowed: false,
        minAmount: '100.00',
        maxAmount: '10000.00',
        logoKey: 'onic',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-lums',
        aggregatorCode: 'LUMS-01',
        name: 'LUMS',
        fullName: 'Lahore University of Management Sciences',
        category: 'education',
        consumerNoLabel: 'Student Voucher Number',
        consumerNoHint: 'Voucher number printed on fee voucher',
        consumerNoPattern: '^[0-9]{8,16}$',
        partialAllowed: false,
        logoKey: 'lums',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
      {
        id: 'biller-fbr',
        aggregatorCode: 'FBR-01',
        name: 'FBR / PRA',
        fullName: 'Federal Board of Revenue (e-Payment)',
        category: 'government',
        consumerNoLabel: 'PSID (17 digits)',
        consumerNoHint: '17-digit PSID from IRIS / e-portal',
        consumerNoPattern: '^[0-9]{17}$',
        partialAllowed: false,
        logoKey: 'fbr',
        status: 'active',
        serviceStatus: 'nominal',
        syncedAt: new Date().toISOString(),
      },
    ];
    billers.forEach((b) => this.billers.set(b.id, b));
  }

  private seedDefaultSavedBillers(): void {
    const saved: StoredSavedBiller[] = [
      {
        id: 'sb-lesco-home',
        customerId: 'cust-hamza-01',
        billerId: 'biller-lesco',
        consumerNo: '09281048194',
        consumerNoMasked: '0928••••194',
        nickname: 'LESCO Home',
        lastPaidAt: '2026-10-24T10:15:00.000Z',
        lastAmount: '18450.00',
        createdAt: '2026-10-01T10:00:00.000Z',
        updatedAt: '2026-10-24T10:15:00.000Z',
      },
      {
        id: 'sb-sngpl-gas',
        customerId: 'cust-hamza-01',
        billerId: 'biller-sngpl',
        consumerNo: '08192038192',
        consumerNoMasked: '0819••••192',
        nickname: 'SNGPL Gas',
        lastPaidAt: '2026-10-20T11:00:00.000Z',
        lastAmount: '4320.00',
        createdAt: '2026-10-03T11:00:00.000Z',
        updatedAt: '2026-10-20T11:00:00.000Z',
      },
      {
        id: 'sb-nayatel-fiber',
        customerId: 'cust-hamza-01',
        billerId: 'biller-nayatel',
        consumerNo: 'NYT884210',
        consumerNoMasked: 'NYT••••210',
        nickname: 'Nayatel Fiber',
        lastPaidAt: '2026-10-18T08:30:00.000Z',
        lastAmount: '4850.00',
        createdAt: '2026-10-05T12:00:00.000Z',
        updatedAt: '2026-10-18T08:30:00.000Z',
      },
    ];
    saved.forEach((s) => this.savedBillers.set(s.id, s));
  }

  getBillerCategories(): StoredBillerCategory[] {
    return Array.from(this.billerCategories.values()).sort((a, b) => a.order - b.order);
  }

  getBillers(category?: string, query?: string): StoredBiller[] {
    let list = Array.from(this.billers.values()).filter((b) => b.status === 'active');
    if (category) {
      list = list.filter((b) => b.category === category);
    }
    if (query && query.trim().length > 0) {
      const q = query.toLowerCase().trim();
      list = list.filter((b) => b.name.toLowerCase().includes(q) || b.fullName.toLowerCase().includes(q));
    }
    return list;
  }

  getBillerById(id: string): StoredBiller | undefined {
    return this.billers.get(id);
  }

  // --- Bill Inquiries ---
  saveBillInquiry(inquiry: StoredBillInquiry): void {
    this.billInquiries.set(inquiry.id, inquiry);
  }

  getBillInquiry(inquiryRef: string): StoredBillInquiry | undefined {
    return this.billInquiries.get(inquiryRef);
  }

  // --- Bill Payments ---
  saveBillPayment(payment: StoredBillPayment): void {
    this.billPayments.set(payment.id, payment);

    // Record in transaction history
    const biller = this.billers.get(payment.billerId);
    const txn: StoredTransaction = {
      id: `txn-${payment.id.replace('bp-', '')}`,
      accountId: payment.fromAccountId,
      customerId: payment.customerId,
      direction: 'debit',
      amount: payment.totalDebit.amount,
      currency: payment.totalDebit.currency,
      counterpartyName: biller ? biller.name : 'Bill Payment',
      counterpartyMasked: payment.consumerNoMasked,
      consumerNumber: payment.consumerNo,
      bank: '1LINK 1Bill',
      description: `Bill Payment · ${biller ? biller.name : 'Utility'} · ${payment.consumerNoMasked}`,
      rail: '1bill',
      type: 'bill',
      categoryKey: biller ? biller.category : 'bills',
      categoryLabel: biller ? biller.name : 'Utility Bills',
      status: payment.status,
      occurredAt: payment.createdAt,
      postedAt: payment.completedAt || payment.createdAt,
      rrn: payment.aggregatorRef,
      stan: payment.stan,
      receiptAvailable: true,
    };
    this.transactions.unshift(txn);
  }

  getBillPayment(id: string): StoredBillPayment | undefined {
    return this.billPayments.get(id);
  }

  // --- Top-ups ---
  saveTopup(topup: StoredTopup): void {
    this.topups.set(topup.id, topup);

    const txn: StoredTransaction = {
      id: `txn-${topup.id.replace('top-', '')}`,
      accountId: topup.fromAccountId,
      customerId: topup.customerId,
      direction: 'debit',
      amount: topup.totalDebit.amount,
      currency: topup.totalDebit.currency,
      counterpartyName: topup.operatorName,
      counterpartyMasked: topup.msisdn.slice(0, 4) + '••••' + topup.msisdn.slice(-3),
      consumerNumber: topup.msisdn,
      bank: '1LINK 1Bill',
      description: `Mobile Top-Up · ${topup.operatorName} · ${topup.msisdn}`,
      rail: '1bill',
      type: 'topup',
      categoryKey: 'mobile_topup',
      categoryLabel: 'Mobile Top-Up',
      status: topup.status,
      occurredAt: topup.createdAt,
      postedAt: topup.completedAt || topup.createdAt,
      rrn: topup.aggregatorRef,
      stan: topup.stan,
      receiptAvailable: true,
    };
    this.transactions.unshift(txn);
  }

  getTopup(id: string): StoredTopup | undefined {
    return this.topups.get(id);
  }

  // --- Saved Billers ---
  getSavedBillers(customerId: string = 'cust-hamza-01'): StoredSavedBiller[] {
    return Array.from(this.savedBillers.values())
      .filter((s) => s.customerId === customerId && !s.deletedAt)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getSavedBillerById(id: string): StoredSavedBiller | undefined {
    const s = this.savedBillers.get(id);
    return s && !s.deletedAt ? s : undefined;
  }

  findSavedBiller(customerId: string, billerId: string, consumerNo: string): StoredSavedBiller | undefined {
    for (const s of this.savedBillers.values()) {
      if (s.customerId === customerId && s.billerId === billerId && s.consumerNo === consumerNo && !s.deletedAt) {
        return s;
      }
    }
    return undefined;
  }

  saveSavedBiller(saved: StoredSavedBiller): void {
    this.savedBillers.set(saved.id, saved);
  }

  updateSavedBillerNickname(id: string, customerId: string, nickname: string): StoredSavedBiller | null {
    const s = this.savedBillers.get(id);
    if (!s || s.customerId !== customerId || s.deletedAt) return null;
    s.nickname = nickname.trim();
    s.updatedAt = new Date().toISOString();
    this.savedBillers.set(id, s);
    return s;
  }

  deleteSavedBiller(id: string, customerId: string): boolean {
    const s = this.savedBillers.get(id);
    if (!s || s.customerId !== customerId || s.deletedAt) return false;
    s.deletedAt = new Date().toISOString();
    s.updatedAt = new Date().toISOString();
    this.savedBillers.set(id, s);
    return true;
  }

  updateSavedBillerLastPaid(customerId: string, billerId: string, consumerNo: string, amount: string): void {
    for (const s of this.savedBillers.values()) {
      if (s.customerId === customerId && s.billerId === billerId && s.consumerNo === consumerNo && !s.deletedAt) {
        s.lastPaidAt = new Date().toISOString();
        s.lastAmount = amount;
        s.updatedAt = new Date().toISOString();
        this.savedBillers.set(s.id, s);
        break;
      }
    }
  }

  // --- Cards & Controls ---
  private seedDefaultCards(): void {
    const defaultCustomerId = 'cust-hamza-01';
    const defaultAccountId = 'acc-0193f-current';
    const cardId = 'card-0193f-titanium';

    const titaniumCard: StoredCard = {
      id: cardId,
      accountId: defaultAccountId,
      customerId: defaultCustomerId,
      issuerToken: 'iss_tok_sec_994829',
      last4: '4829',
      expiryMonth: 9,
      expiryYear: 2029,
      embossedName: 'HAMZA TARIQ',
      network: '1LINK',
      product: 'debit_titanium',
      status: 'active',
      pendingOperation: null,
      controls: {
        ecommerce: true,
        international: false,
        limits: {
          atm: {
            amount: { amount: '100000.00', currency: 'PKR' },
            max: { amount: '200000.00', currency: 'PKR' },
          },
          pos: {
            amount: { amount: '250000.00', currency: 'PKR' },
            max: { amount: '500000.00', currency: 'PKR' },
          },
          ecommerce: {
            amount: { amount: '150000.00', currency: 'PKR' },
            max: { amount: '200000.00', currency: 'PKR' },
          },
        },
      },
      replacement: null,
      createdAt: '2026-09-01T10:00:00.000Z',
      updatedAt: '2026-11-20T12:00:00.000Z',
    };

    this.cards.set(cardId, titaniumCard);
  }

  getCards(customerId: string): StoredCard[] {
    const list: StoredCard[] = [];
    for (const card of this.cards.values()) {
      if (card.customerId === customerId) {
        list.push({ ...card });
      }
    }
    return list;
  }

  getCardById(cardId: string): StoredCard | undefined {
    const card = this.cards.get(cardId);
    return card ? { ...card } : undefined;
  }

  freezeCard(cardId: string): StoredCard {
    const card = this.cards.get(cardId);
    if (!card) throw new Error('Card not found');
    if (card.status === 'blocked_lost') {
      throw new Error('Cannot freeze a blocked card');
    }
    card.status = 'frozen';
    card.updatedAt = new Date().toISOString();
    this.cards.set(cardId, card);
    return { ...card };
  }

  unfreezeCard(cardId: string): StoredCard {
    const card = this.cards.get(cardId);
    if (!card) throw new Error('Card not found');
    if (card.status === 'blocked_lost') {
      throw new Error('Cannot unfreeze a blocked card');
    }
    card.status = 'active';
    card.updatedAt = new Date().toISOString();
    this.cards.set(cardId, card);
    return { ...card };
  }

  updateCardControls(
    cardId: string,
    update: {
      ecommerce?: boolean;
      international?: boolean;
      atmLimit?: string;
      posLimit?: string;
      ecommerceLimit?: string;
    },
  ): StoredCard {
    const card = this.cards.get(cardId);
    if (!card) throw new Error('Card not found');
    if (card.status === 'blocked_lost') {
      throw new Error('Cannot update controls on a blocked card');
    }

    if (update.ecommerce !== undefined) card.controls.ecommerce = update.ecommerce;
    if (update.international !== undefined) card.controls.international = update.international;

    if (update.atmLimit !== undefined) {
      const val = parseFloat(update.atmLimit);
      const maxVal = parseFloat(card.controls.limits.atm.max.amount);
      if (isNaN(val) || val < 0 || val > maxVal) {
        throw new Error(`ATM limit must be between 0 and Rs ${maxVal.toLocaleString()}`);
      }
      card.controls.limits.atm.amount.amount = val.toFixed(2);
    }

    if (update.posLimit !== undefined) {
      const val = parseFloat(update.posLimit);
      const maxVal = parseFloat(card.controls.limits.pos.max.amount);
      if (isNaN(val) || val < 0 || val > maxVal) {
        throw new Error(`POS limit must be between 0 and Rs ${maxVal.toLocaleString()}`);
      }
      card.controls.limits.pos.amount.amount = val.toFixed(2);
    }

    if (update.ecommerceLimit !== undefined) {
      const val = parseFloat(update.ecommerceLimit);
      const maxVal = parseFloat(card.controls.limits.ecommerce.max.amount);
      if (isNaN(val) || val < 0 || val > maxVal) {
        throw new Error(`E-commerce limit must be between 0 and Rs ${maxVal.toLocaleString()}`);
      }
      card.controls.limits.ecommerce.amount.amount = val.toFixed(2);
    }

    card.updatedAt = new Date().toISOString();
    this.cards.set(cardId, card);
    return { ...card };
  }

  createPinSession(cardId: string): StoredPinSession {
    const card = this.cards.get(cardId);
    if (!card) throw new Error('Card not found');
    if (card.status === 'blocked_lost') {
      throw new Error('Cannot set PIN on a blocked card');
    }

    const session: StoredPinSession = {
      cardId,
      sessionUrl: `https://processor.1link.net.pk/secure/pin?session=${Math.random().toString(36).substring(2, 15)}`,
      sessionToken: `tok_${Math.random().toString(36).substring(2, 18)}`,
      expiresAt: new Date(Date.now() + 120 * 1000).toISOString(),
    };
    this.pinSessions.set(cardId, session);
    return session;
  }

  reportCardLost(
    cardId: string,
    reason: 'lost' | 'stolen' | 'damaged',
    deliveryAddressId?: string,
  ): { card: StoredCard; replacement: StoredCardReplacement } {
    const card = this.cards.get(cardId);
    if (!card) throw new Error('Card not found');

    card.status = 'blocked_lost';
    const replacement: StoredCardReplacement = {
      reference: `REQ-CRD-${Date.now().toString().slice(-6)}`,
      reason,
      status: 'requested',
      etaDays: 5,
      deliveryAddress: 'House 42, Street 7, F-8/3, Islamabad',
      createdAt: new Date().toISOString(),
    };

    card.replacement = replacement;
    card.updatedAt = new Date().toISOString();
    this.cards.set(cardId, card);

    return { card: { ...card }, replacement };
  }

  // ==========================================
  // Insights Seeds & Methods
  // ==========================================
  private seedDefaultInsights(): void {
    const categories: StoredInsightCategory[] = [
      { key: 'groceries', label: 'Groceries & Dining', iconKey: 'shopping-cart', color: '#F59E0B' },
      { key: 'utilities', label: 'Utilities & Bills', iconKey: 'zap', color: '#38BDF8' },
      { key: 'shopping', label: 'Shopping & E-Commerce', iconKey: 'shopping-bag', color: '#818CF8' },
      { key: 'transport', label: 'Transport & Fuel', iconKey: 'car', color: '#10B981' },
      { key: 'healthcare', label: 'Health & Medical', iconKey: 'heart-pulse', color: '#EC4899' },
      { key: 'entertainment', label: 'Entertainment', iconKey: 'film', color: '#A855F7' },
      { key: 'education', label: 'Education & Fees', iconKey: 'graduation-cap', color: '#06B6D4' },
      { key: 'transfers', label: 'Transfers & Family', iconKey: 'arrow-up-right', color: '#64748B' },
      { key: 'other', label: 'Other & Miscellaneous', iconKey: 'more-horizontal', color: '#94A3B8' },
    ];
    for (const c of categories) {
      this.insightCategories.set(c.key, c);
    }

    const nov2026: StoredMonthlyRollup = {
      month: '2026-11',
      currency: 'PKR',
      totalSpent: { amount: '248500.00', currency: 'PKR' },
      totalIn: { amount: '420000.00', currency: 'PKR' },
      net: { amount: '171500.00', currency: 'PKR' },
      previousMonthSpent: { amount: '283700.00', currency: 'PKR' },
      changePct: '-12.4',
      categories: [
        { key: 'groceries', label: 'Groceries & Dining', amount: { amount: '104370.00', currency: 'PKR' }, share: '42.0', count: 23, color: '#F59E0B' },
        { key: 'utilities', label: 'Utilities & Bills', amount: { amount: '59640.00', currency: 'PKR' }, share: '24.0', count: 6, color: '#38BDF8' },
        { key: 'shopping', label: 'Shopping & E-Commerce', amount: { amount: '44730.00', currency: 'PKR' }, share: '18.0', count: 14, color: '#818CF8' },
        { key: 'transport', label: 'Transport & Fuel', amount: { amount: '27335.00', currency: 'PKR' }, share: '11.0', count: 9, color: '#10B981' },
        { key: 'other', label: 'Other & Miscellaneous', amount: { amount: '12425.00', currency: 'PKR' }, share: '5.0', count: 4, color: '#94A3B8' },
      ],
      generatedAt: '2026-11-24T20:00:00Z',
    };
    this.monthlyRollups.set('2026-11', nov2026);

    const oct2026: StoredMonthlyRollup = {
      month: '2026-10',
      currency: 'PKR',
      totalSpent: { amount: '283700.00', currency: 'PKR' },
      totalIn: { amount: '350000.00', currency: 'PKR' },
      net: { amount: '66300.00', currency: 'PKR' },
      previousMonthSpent: { amount: '270000.00', currency: 'PKR' },
      changePct: '+5.1',
      categories: [
        { key: 'groceries', label: 'Groceries & Dining', amount: { amount: '119154.00', currency: 'PKR' }, share: '42.0', count: 26, color: '#F59E0B' },
        { key: 'utilities', label: 'Utilities & Bills', amount: { amount: '68088.00', currency: 'PKR' }, share: '24.0', count: 8, color: '#38BDF8' },
        { key: 'shopping', label: 'Shopping & E-Commerce', amount: { amount: '51066.00', currency: 'PKR' }, share: '18.0', count: 17, color: '#818CF8' },
        { key: 'transport', label: 'Transport & Fuel', amount: { amount: '31207.00', currency: 'PKR' }, share: '11.0', count: 11, color: '#10B981' },
        { key: 'other', label: 'Other & Miscellaneous', amount: { amount: '14185.00', currency: 'PKR' }, share: '5.0', count: 5, color: '#94A3B8' },
      ],
      generatedAt: '2026-10-31T23:59:59Z',
    };
    this.monthlyRollups.set('2026-10', oct2026);

    const sep2026: StoredMonthlyRollup = {
      month: '2026-09',
      currency: 'PKR',
      totalSpent: { amount: '270000.00', currency: 'PKR' },
      totalIn: { amount: '350000.00', currency: 'PKR' },
      net: { amount: '80000.00', currency: 'PKR' },
      previousMonthSpent: { amount: '265000.00', currency: 'PKR' },
      changePct: '+1.9',
      categories: [
        { key: 'groceries', label: 'Groceries & Dining', amount: { amount: '108000.00', currency: 'PKR' }, share: '40.0', count: 24, color: '#F59E0B' },
        { key: 'utilities', label: 'Utilities & Bills', amount: { amount: '67500.00', currency: 'PKR' }, share: '25.0', count: 7, color: '#38BDF8' },
        { key: 'shopping', label: 'Shopping & E-Commerce', amount: { amount: '48600.00', currency: 'PKR' }, share: '18.0', count: 15, color: '#818CF8' },
        { key: 'transport', label: 'Transport & Fuel', amount: { amount: '32400.00', currency: 'PKR' }, share: '12.0', count: 10, color: '#10B981' },
        { key: 'other', label: 'Other & Miscellaneous', amount: { amount: '13500.00', currency: 'PKR' }, share: '5.0', count: 3, color: '#94A3B8' },
      ],
      generatedAt: '2026-09-30T23:59:59Z',
    };
    this.monthlyRollups.set('2026-09', sep2026);
  }

  getInsightCategories(): StoredInsightCategory[] {
    return Array.from(this.insightCategories.values());
  }

  getInsightMonths(): string[] {
    return Array.from(this.monthlyRollups.keys()).sort().reverse();
  }

  getMonthlyInsight(month?: string, customerId: string = 'cust-hamza-01'): StoredMonthlyRollup {
    const targetMonth = month || '2026-11';
    const rollup = this.monthlyRollups.get(targetMonth);
    if (!rollup) {
      return {
        month: targetMonth,
        currency: 'PKR',
        totalSpent: { amount: '0.00', currency: 'PKR' },
        totalIn: { amount: '0.00', currency: 'PKR' },
        net: { amount: '0.00', currency: 'PKR' },
        previousMonthSpent: { amount: '0.00', currency: 'PKR' },
        changePct: '0.0',
        categories: [],
        generatedAt: new Date().toISOString(),
      };
    }
    return rollup;
  }

  recategoriseTransaction(txnId: string, categoryKey: string, applyToMerchant: boolean = true): StoredTransaction {
    const txn = this.transactions.find((t) => t.id === txnId);
    if (!txn) throw new Error('Transaction not found');

    const cat = this.insightCategories.get(categoryKey);
    if (!cat) throw new Error(`Invalid category: ${categoryKey}`);

    txn.categoryKey = cat.key;
    txn.categoryLabel = cat.label;

    if (applyToMerchant && txn.counterpartyName) {
      const merchantKey = txn.counterpartyName.trim().toUpperCase();
      this.merchantCategoryOverrides.set(merchantKey, cat.key);
      for (const otherTxn of this.transactions) {
        if (otherTxn.counterpartyName && otherTxn.counterpartyName.trim().toUpperCase() === merchantKey) {
          otherTxn.categoryKey = cat.key;
          otherTxn.categoryLabel = cat.label;
        }
      }
    }
    return { ...txn };
  }

  // ==========================================
  // Notifications Seeds & Methods
  // ==========================================
  private seedDefaultNotifications(): void {
    const defaultCustomerId = 'cust-hamza-01';
    const list: StoredNotification[] = [
      {
        id: 'notif-001',
        customerId: defaultCustomerId,
        type: 'transfer_sent',
        category: 'transaction',
        title: 'Money Sent via Raast',
        body: 'Rs 15,000.00 successfully transferred to Ayesha Malik.',
        deepLink: 'app://transactions/txn-0193-alfatah',
        readAt: null,
        createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      },
      {
        id: 'notif-002',
        customerId: defaultCustomerId,
        type: 'security.device_bound',
        category: 'security',
        title: 'New Device Paired',
        body: 'iPhone 16 Pro registered with Biometric & Device Binding.',
        deepLink: 'app://settings/security',
        readAt: null,
        createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      },
      {
        id: 'notif-003',
        customerId: defaultCustomerId,
        type: 'bill_paid',
        category: 'transaction',
        title: 'Bill Payment Succeeded',
        body: 'Rs 18,450.00 paid to LESCO Electricity (Consumer: 0928104819400).',
        deepLink: 'app://bills',
        readAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 13 * 3600 * 1000).toISOString(),
      },
      {
        id: 'notif-004',
        customerId: defaultCustomerId,
        type: 'statement_ready',
        category: 'info',
        title: 'October 2026 e-Statement Ready',
        body: 'Your official monthly bank e-statement is ready for secure download.',
        deepLink: 'app://statements',
        readAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 28 * 3600 * 1000).toISOString(),
      },
      {
        id: 'notif-005',
        customerId: defaultCustomerId,
        type: 'security.pin_changed',
        category: 'security',
        title: 'Debit Card PIN Updated',
        body: 'Card PIN for Apex Titanium •••• 4829 updated at 1LINK host.',
        deepLink: 'app://cards',
        readAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 50 * 3600 * 1000).toISOString(),
      },
    ];

    for (const n of list) {
      this.notifications.set(n.id, n);
    }
  }

  getNotifications(customerId: string = 'cust-hamza-01', category?: string): StoredNotification[] {
    const all = Array.from(this.notifications.values()).filter((n) => n.customerId === customerId);
    const filtered = category && category !== 'all' ? all.filter((n) => n.category === category) : all;
    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getUnreadNotificationCount(customerId: string = 'cust-hamza-01'): number {
    return Array.from(this.notifications.values()).filter((n) => n.customerId === customerId && !n.readAt).length;
  }

  markNotificationRead(id: string, customerId: string = 'cust-hamza-01'): StoredNotification {
    const notif = this.notifications.get(id);
    if (!notif || notif.customerId !== customerId) throw new Error('Notification not found');
    notif.readAt = new Date().toISOString();
    this.notifications.set(id, notif);
    return { ...notif };
  }

  markAllNotificationsRead(customerId: string = 'cust-hamza-01'): number {
    let count = 0;
    for (const [id, notif] of this.notifications.entries()) {
      if (notif.customerId === customerId && !notif.readAt) {
        notif.readAt = new Date().toISOString();
        this.notifications.set(id, notif);
        count++;
      }
    }
    return count;
  }

  registerPushToken(customerId: string = 'cust-hamza-01', data: { token: string; provider: 'expo' | 'fcm' | 'apns'; platform: 'ios' | 'android'; appVersion: string }): StoredPushToken {
    const id = `token-${customerId}-${data.platform}`;
    const token: StoredPushToken = {
      id,
      customerId,
      deviceId: `dev-${customerId}`,
      token: data.token,
      provider: data.provider,
      platform: data.platform,
      appVersion: data.appVersion,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.pushTokens.set(id, token);
    return token;
  }

  deletePushToken(customerId: string = 'cust-hamza-01'): boolean {
    let deleted = false;
    for (const [id, t] of this.pushTokens.entries()) {
      if (t.customerId === customerId) {
        this.pushTokens.delete(id);
        deleted = true;
      }
    }
    return deleted;
  }

  getNotificationSettings(): any {
    return {
      transactionAlerts: { push: true, sms: true, mandatory: true },
      securityAlerts: { push: true, sms: true, mandatory: true },
      marketing: false,
    };
  }

  // ==========================================
  // Support Seeds & Methods
  // ==========================================
  private seedDefaultSupport(): void {
    const defaultCustomerId = 'cust-hamza-01';

    // FAQ Categories
    const faqCats: StoredFaqCategory[] = [
      { id: 'faq-cat-acc', name: 'Account & Security', iconKey: 'shield-check', position: 1 },
      { id: 'faq-cat-txn', name: 'Transfers & Raast', iconKey: 'arrow-up-right', position: 2 },
      { id: 'faq-cat-bills', name: 'Bills & Top-Up', iconKey: 'receipt', position: 3 },
      { id: 'faq-cat-cards', name: 'Debit Cards & ATM', iconKey: 'credit-card', position: 4 },
    ];
    for (const cat of faqCats) {
      this.faqCategories.set(cat.id, cat);
    }

    // FAQs
    const faqsList: StoredFaq[] = [
      {
        id: 'faq-01',
        categoryId: 'faq-cat-cards',
        question: 'How do I change my debit card PIN?',
        answerMd: 'You can change your PIN directly from the Cards tab by tapping **Change PIN**. A secure 120-second session will connect you directly to our 1LINK HSM processor without storing PIN details on bank servers.',
        locale: 'en',
        status: 'published',
        position: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'faq-02',
        categoryId: 'faq-cat-txn',
        question: 'What are the daily Raast transfer limits?',
        answerMd: 'The default daily Raast transfer limit is **Rs 500,000.00**. You can adjust your limits within bank-approved bands or submit a maker-checker request for high-value transactions.',
        locale: 'en',
        status: 'published',
        position: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'faq-03',
        categoryId: 'faq-cat-bills',
        question: 'How long does a utility bill payment take to post?',
        answerMd: 'Bills paid through our integrated 1Bill aggregator are confirmed **instantly in real time**. You will receive an immediate confirmation SMS, push alert, and digital payment receipt.',
        locale: 'en',
        status: 'published',
        position: 3,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'faq-04',
        categoryId: 'faq-cat-cards',
        question: 'What happens if I freeze my debit card?',
        answerMd: 'Freezing takes effect within **5 seconds** at the card processor. All POS, online transactions, and ATM cash withdrawals are immediately blocked. You can unfreeze anytime with biometric verification.',
        locale: 'en',
        status: 'published',
        position: 4,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'faq-05',
        categoryId: 'faq-cat-acc',
        question: 'What is Biometric & Device Binding?',
        answerMd: 'Your account is cryptographically bound to your specific hardware device using hardware-backed Secure Enclave keys. Unrecognized devices cannot sign transactions.',
        locale: 'en',
        status: 'published',
        position: 5,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    for (const f of faqsList) {
      this.faqs.set(f.id, f);
    }

    // Complaint Categories
    const compCats: StoredComplaintCategory[] = [
      { id: 'comp-cat-transfer', name: 'Failed or Pending Transfer', slaBusinessDays: 2, active: true },
      { id: 'comp-cat-bill', name: 'Bill Payment Deduction Issue', slaBusinessDays: 3, active: true },
      { id: 'comp-cat-card', name: 'Card Dispute or ATM Cash Not Dispensed', slaBusinessDays: 5, active: true },
      { id: 'comp-cat-fraud', name: 'Suspected Unauthorized Activity / Fraud', slaBusinessDays: 1, active: true },
      { id: 'comp-cat-other', name: 'General Banking Complaint', slaBusinessDays: 7, active: true },
    ];
    for (const cc of compCats) {
      this.complaintCategories.set(cc.id, cc);
    }

    // Seeded Complaint for cust-hamza-01
    const complaint1: StoredComplaint = {
      id: 'cmp-0193-001',
      ticketNo: 'CMP-2026-000123',
      customerId: defaultCustomerId,
      categoryId: 'comp-cat-transfer',
      categoryName: 'Failed or Pending Transfer',
      subject: 'Raast transfer pending for 2 days',
      description: 'I sent Rs 50,000 on 14 Nov to Muhammad U. via Raast. The money was debited from my account but recipient has not received the credit.',
      transactionId: 'txn-0193-alfatah',
      status: 'in_progress',
      slaDueAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      events: [
        {
          id: 'ev-01',
          complaintId: 'cmp-0193-001',
          type: 'submitted',
          actorType: 'customer',
          actorId: defaultCustomerId,
          body: 'Complaint registered by customer.',
          at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        },
        {
          id: 'ev-02',
          complaintId: 'cmp-0193-001',
          type: 'staff_message',
          actorType: 'staff',
          actorId: 'staff-01',
          body: 'We are investigating with 1LINK clearing house and the beneficiary bank.',
          at: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        },
      ],
      createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    };
    this.complaints.set(complaint1.id, complaint1);

    // Seeded Branches & ATMs (PostGIS coordinates in Pakistan)
    const branchesList: StoredBranch[] = [
      {
        id: 'br-01',
        type: 'branch',
        name: 'Apex Bank Flagship Branch & Lounge',
        address: 'Plot 14-C, Main Boulevard, Gulberg III',
        city: 'Lahore',
        location: { lat: 31.5102, lng: 74.3441 },
        openingHours: 'Mon-Fri: 9:00 AM - 5:00 PM · Sat: 9:00 AM - 1:30 PM',
        is24x7: false,
        services: ['cash_deposit', 'foreign_exchange', 'priority_lounge', 'lockers'],
        status: 'active',
      },
      {
        id: 'br-02',
        type: 'atm',
        name: 'Apex 24/7 Smart ATM — Liberty Market',
        address: 'Liberty Roundabout, Commercial Zone, Gulberg III',
        city: 'Lahore',
        location: { lat: 31.5120, lng: 74.3430 },
        openingHours: '24/7 All Days',
        is24x7: true,
        services: ['cash_withdrawal', 'biometric_cash', 'pin_change', 'bill_pay'],
        status: 'active',
      },
      {
        id: 'br-03',
        type: 'atm',
        name: 'Apex 24/7 Smart ATM — DHA Phase 5',
        address: 'CCA Commercial Area, DHA Phase 5',
        city: 'Lahore',
        location: { lat: 31.4704, lng: 74.4101 },
        openingHours: '24/7 All Days',
        is24x7: true,
        services: ['cash_withdrawal', 'biometric_cash', 'cash_deposit'],
        status: 'active',
      },
      {
        id: 'br-04',
        type: 'branch',
        name: 'Apex Bank Corporate Center — I.I. Chundrigar',
        address: 'Apex Tower, I.I. Chundrigar Road',
        city: 'Karachi',
        location: { lat: 24.8530, lng: 67.0089 },
        openingHours: 'Mon-Fri: 9:00 AM - 5:30 PM',
        is24x7: false,
        services: ['corporate_banking', 'forex', 'trade_finance', 'safe_deposit'],
        status: 'active',
      },
      {
        id: 'br-05',
        type: 'atm',
        name: 'Apex 24/7 Cash Express — Clifton Block 5',
        address: 'Marine Drive, Block 5, Clifton',
        city: 'Karachi',
        location: { lat: 24.8190, lng: 67.0320 },
        openingHours: '24/7 All Days',
        is24x7: true,
        services: ['cash_withdrawal', 'biometric_cash'],
        status: 'active',
      },
      {
        id: 'br-06',
        type: 'branch',
        name: 'Apex Bank Federal Capital Branch',
        address: 'Jinnah Avenue, Blue Area',
        city: 'Islamabad',
        location: { lat: 33.7150, lng: 73.0600 },
        openingHours: 'Mon-Fri: 9:00 AM - 5:00 PM',
        is24x7: false,
        services: ['cash_deposit', 'priority_banking', 'atm_24x7'],
        status: 'active',
      },
      {
        id: 'br-07',
        type: 'atm',
        name: 'Apex 24/7 ATM — F-7 Markaz',
        address: 'Jinnah Super Market, F-7 Markaz',
        city: 'Islamabad',
        location: { lat: 33.7220, lng: 73.0540 },
        openingHours: '24/7 All Days',
        is24x7: true,
        services: ['cash_withdrawal', 'biometric_cash', 'bill_pay'],
        status: 'active',
      },
    ];

    for (const b of branchesList) {
      this.branches.set(b.id, b);
    }
  }

  getFaqCategories(): StoredFaqCategory[] {
    return Array.from(this.faqCategories.values()).sort((a, b) => a.position - b.position);
  }

  getFaqs(categoryId?: string, query?: string): StoredFaq[] {
    let list = Array.from(this.faqs.values()).filter((f) => f.status === 'published');
    if (categoryId) {
      list = list.filter((f) => f.categoryId === categoryId);
    }
    if (query) {
      const q = query.toLowerCase();
      list = list.filter((f) => f.question.toLowerCase().includes(q) || f.answerMd.toLowerCase().includes(q));
    }
    return list.sort((a, b) => a.position - b.position);
  }

  getComplaintCategories(): StoredComplaintCategory[] {
    return Array.from(this.complaintCategories.values()).filter((c) => c.active);
  }

  createComplaint(data: {
    customerId: string;
    categoryId: string;
    subject: string;
    description: string;
    transactionId?: string;
  }): StoredComplaint {
    const cat = this.complaintCategories.get(data.categoryId);
    const categoryName = cat ? cat.name : 'General Complaint';
    const slaDays = cat ? cat.slaBusinessDays : 5;

    const id = `cmp-${Date.now().toString().slice(-6)}`;
    const ticketNo = `CMP-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const slaDueAt = new Date(Date.now() + slaDays * 24 * 3600 * 1000).toISOString();

    const complaint: StoredComplaint = {
      id,
      ticketNo,
      customerId: data.customerId,
      categoryId: data.categoryId,
      categoryName,
      subject: data.subject,
      description: data.description,
      transactionId: data.transactionId,
      status: 'submitted',
      slaDueAt,
      events: [
        {
          id: `ev-${Date.now()}`,
          complaintId: id,
          type: 'submitted',
          actorType: 'customer',
          actorId: data.customerId,
          body: 'Complaint registered by customer.',
          at: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.complaints.set(id, complaint);
    return complaint;
  }

  getComplaints(customerId: string = 'cust-hamza-01'): StoredComplaint[] {
    return Array.from(this.complaints.values())
      .filter((c) => c.customerId === customerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getComplaintById(id: string): StoredComplaint | null {
    const direct = this.complaints.get(id);
    if (direct) return direct;
    for (const c of this.complaints.values()) {
      if (c.ticketNo === id) return c;
    }
    return null;
  }

  addComplaintMessage(id: string, actorType: 'customer' | 'staff', body: string, actorId?: string): StoredComplaint {
    const complaint = this.getComplaintById(id);
    if (!complaint) throw new Error('Complaint not found');

    const event: StoredComplaintEvent = {
      id: `ev-${Date.now()}`,
      complaintId: complaint.id,
      type: actorType === 'customer' ? 'customer_message' : 'staff_message',
      actorType,
      actorId,
      body,
      at: new Date().toISOString(),
    };

    complaint.events.push(event);
    if (actorType === 'customer' && complaint.status === 'awaiting_customer') {
      complaint.status = 'in_progress';
    }
    complaint.updatedAt = new Date().toISOString();
    this.complaints.set(complaint.id, complaint);
    return { ...complaint };
  }

  reopenComplaint(id: string): StoredComplaint {
    const complaint = this.getComplaintById(id);
    if (!complaint) throw new Error('Complaint not found');
    if (complaint.status !== 'resolved') {
      throw new Error('Only resolved complaints can be reopened.');
    }

    complaint.status = 'reopened';
    complaint.events.push({
      id: `ev-${Date.now()}`,
      complaintId: complaint.id,
      type: 'reopened',
      actorType: 'customer',
      body: 'Customer reopened complaint within 7-day resolution window.',
      at: new Date().toISOString(),
    });
    complaint.updatedAt = new Date().toISOString();
    this.complaints.set(complaint.id, complaint);
    return { ...complaint };
  }

  getBranches(lat?: number, lng?: number, radiusKm: number = 20, type: string = 'all', city?: string): (StoredBranch & { distanceKm?: string })[] {
    let list = Array.from(this.branches.values()).filter((b) => b.status === 'active');
    if (type !== 'all') {
      list = list.filter((b) => b.type === type);
    }
    if (city) {
      list = list.filter((b) => b.city.toLowerCase() === city.toLowerCase());
    }

    if (lat !== undefined && lng !== undefined) {
      return list
        .map((b) => {
          // Haversine distance formula
          const R = 6371; // km
          const dLat = ((b.location.lat - lat) * Math.PI) / 180;
          const dLng = ((b.location.lng - lng) * Math.PI) / 180;
          const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos((lat * Math.PI) / 180) * Math.cos((b.location.lat * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          const distanceKm = (R * c).toFixed(1);
          return { ...b, distanceKm };
        })
        .sort((a, b) => parseFloat(a.distanceKm) - parseFloat(b.distanceKm));
    }

    return list.map((b) => ({ ...b, distanceKm: '1.2' }));
  }

  getCities(): string[] {
    return ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad'];
  }

  // ==========================================
  // Back-Office Admin Seeds & Methods
  // ==========================================
  private seedDefaultAdmin(): void {
    // Staff Users
    const staffList: StoredStaffUser[] = [
      {
        id: 'staff-01',
        displayName: 'Ahmed Khan',
        email: 'ahmed.khan@apexbank.pk',
        roles: ['operations', 'support'],
        status: 'active',
        lastLoginAt: new Date().toISOString(),
      },
      {
        id: 'staff-02',
        displayName: 'Sarah Ahmed',
        email: 'sarah.ahmed@apexbank.pk',
        roles: ['compliance'],
        status: 'active',
        lastLoginAt: new Date().toISOString(),
      },
      {
        id: 'staff-03',
        displayName: 'Bilal Raza',
        email: 'bilal.raza@apexbank.pk',
        roles: ['admin'],
        status: 'active',
        lastLoginAt: new Date().toISOString(),
      },
    ];
    for (const s of staffList) {
      this.staffUsers.set(s.id, s);
    }

    // Approvals (Maker-Checker)
    const approvalList: StoredApproval[] = [
      {
        id: 'appr-01',
        actionType: 'limit.change',
        targetType: 'customer',
        targetId: 'cust-hamza-01',
        payload: { customerId: 'cust-hamza-01', channel: 'raast', newDailyLimit: '1000000.00', previousDailyLimit: '500000.00' },
        reason: 'Customer requested temporary Raast limit increase for authorized vehicle purchase.',
        status: 'pending',
        makerId: 'staff-01',
        makerName: 'Ahmed Khan',
        createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
        expiresAt: new Date(Date.now() + 20 * 3600 * 1000).toISOString(),
      },
      {
        id: 'appr-02',
        actionType: 'account.block',
        targetType: 'account',
        targetId: 'acc-0193f-current',
        payload: { accountId: 'acc-0193f-current', reasonCode: 'SUSPECTED_PHISHING_ATTEMPT' },
        reason: 'Suspicious IP login followed by 3 failed PIN attempts within 10 minutes.',
        status: 'pending',
        makerId: 'staff-01',
        makerName: 'Ahmed Khan',
        createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        expiresAt: new Date(Date.now() + 22 * 3600 * 1000).toISOString(),
      },
    ];
    for (const a of approvalList) {
      this.approvals.set(a.id, a);
    }

    // Monitoring Alerts
    const alertList: StoredMonitoringAlert[] = [
      {
        id: 'al-01',
        ruleCode: 'VELOCITY_COUNT',
        ruleName: 'Rapid Transaction Velocity (>10 in 1h)',
        severity: 'high',
        customerId: 'cust-hamza-01',
        customerName: 'Muhammad Hamza',
        paymentIds: ['txn-0193-alfatah', 'txn-0193-lesco'],
        details: { count: 12, windowMinutes: 60, threshold: 10 },
        status: 'open',
        createdAt: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
      },
      {
        id: 'al-02',
        ruleCode: 'LARGE_SINGLE',
        ruleName: 'Single Payment >= PKR 200,000',
        severity: 'medium',
        customerId: 'cust-hamza-01',
        customerName: 'Muhammad Hamza',
        paymentIds: ['txn-0193-salary'],
        details: { amount: '350000.00', currency: 'PKR', threshold: '200000.00' },
        status: 'closed_legitimate',
        assigneeId: 'staff-02',
        resolutionNote: 'Verified payroll credit from registered employer Systems Ltd.',
        createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 22 * 3600 * 1000).toISOString(),
      },
    ];
    for (const al of alertList) {
      this.monitoringAlerts.set(al.id, al);
    }

    // Audit Logs
    this.auditLogs = [
      {
        id: 'aud-01',
        actorType: 'customer',
        actorId: 'cust-hamza-01',
        actorName: 'Muhammad Hamza',
        action: 'auth.biometric_login',
        targetType: 'session',
        targetId: 'ses-001',
        ip: '192.168.18.23',
        data: { deviceModel: 'iPhone 16 Pro', os: 'iOS 18.2' },
        createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
      },
      {
        id: 'aud-02',
        actorType: 'customer',
        actorId: 'cust-hamza-01',
        actorName: 'Muhammad Hamza',
        action: 'card.pin_session_created',
        targetType: 'card',
        targetId: 'card-0193f-titanium',
        ip: '192.168.18.23',
        data: { channel: '1link_hsm' },
        createdAt: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
      },
      {
        id: 'aud-03',
        actorType: 'staff',
        actorId: 'staff-01',
        actorName: 'Ahmed Khan',
        action: 'approval.submitted',
        targetType: 'customer',
        targetId: 'cust-hamza-01',
        ip: '10.0.4.15',
        data: { actionType: 'limit.change', newLimit: '1000000.00' },
        createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
      },
    ];
  }

  getStaffMe(staffId: string = 'staff-01'): StoredStaffUser {
    const staff = this.staffUsers.get(staffId) || Array.from(this.staffUsers.values())[0];
    return staff;
  }

  searchCustomers(q?: string): any[] {
    const list = Array.from(this.customers.values());
    if (!q) {
      return list.map((c) => ({
        id: c.id,
        fullName: c.fullName,
        phoneMasked: c.phone.replace(/(\+92\s?\d{3})\s?\d{4}\s?(\d{3})/, '$1 ••• $2'),
        cnicMasked: c.cnic.replace(/(\d{5}-)\d{7}(-\d)/, '$1•••••••$2'),
        status: c.status,
        iban: c.iban,
        createdAt: c.createdAt,
      }));
    }

    const query = q.toLowerCase();
    return list
      .filter(
        (c) =>
          c.fullName.toLowerCase().includes(query) ||
          c.phone.includes(query) ||
          c.cnic.includes(query) ||
          c.iban.toLowerCase().includes(query)
      )
      .map((c) => ({
        id: c.id,
        fullName: c.fullName,
        phoneMasked: c.phone.replace(/(\+92\s?\d{3})\s?\d{4}\s?(\d{3})/, '$1 ••• $2'),
        cnicMasked: c.cnic.replace(/(\d{5}-)\d{7}(-\d)/, '$1•••••••$2'),
        status: c.status,
        iban: c.iban,
        createdAt: c.createdAt,
      }));
  }

  getCustomer360(customerId: string = 'cust-hamza-01'): any {
    const customer = this.customers.get(customerId) || Array.from(this.customers.values())[0];
    const account = this.accounts.get(customer.accountId);
    const card = Array.from(this.cards.values()).find((c) => c.customerId === customer.id);
    const complaints = Array.from(this.complaints.values()).filter((c) => c.customerId === customer.id);
    const alerts = Array.from(this.monitoringAlerts.values()).filter((a) => a.customerId === customer.id && (a.status === 'open' || a.status === 'assigned'));

    return {
      id: customer.id,
      fullName: customer.fullName,
      phoneMasked: customer.phone.replace(/(\+92\s?\d{3})\s?\d{4}\s?(\d{3})/, '$1 ••• $2'),
      cnicMasked: customer.cnic.replace(/(\d{5}-)\d{7}(-\d)/, '$1•••••••$2'),
      dob: customer.dob,
      status: customer.status,
      kyc: { status: 'approved', tier: 1 },
      accounts: account
        ? [
            {
              id: account.id,
              name: account.name,
              maskedIban: account.maskedIban,
              available: { amount: account.availableBalance, currency: account.currency },
              ledger: { amount: account.ledgerBalance, currency: account.currency },
              status: account.status,
            },
          ]
        : [],
      cards: card
        ? [
            {
              id: card.id,
              last4: card.last4,
              embossedName: card.embossedName,
              status: card.status,
              network: card.network,
              expiry: `${String(card.expiryMonth).padStart(2, '0')}/${card.expiryYear}`,
            },
          ]
        : [],
      devices: [
        {
          id: 'dev-01',
          model: 'iPhone 16 Pro',
          platform: 'iOS 18.2',
          status: 'active',
          boundAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
          lastSeenAt: new Date().toISOString(),
        },
      ],
      complaintsCount: complaints.length,
      openAlertsCount: alerts.length,
    };
  }

  revealCustomerPii(customerId: string, staffId: string, field: string, reason: string): { value: string; expiresInSeconds: number } {
    const customer = this.customers.get(customerId) || Array.from(this.customers.values())[0];
    let value = '';
    if (field === 'cnic') value = customer.cnic;
    else if (field === 'phone') value = customer.phone;
    else if (field === 'iban') value = customer.iban;
    else if (field === 'dob') value = customer.dob;
    else value = 'UNREVEALED';

    this.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorType: 'staff',
      actorId: staffId,
      actorName: 'Ahmed Khan',
      action: 'pii.revealed',
      targetType: 'customer',
      targetId: customerId,
      ip: '10.0.4.15',
      data: { field, reason, customerId },
      createdAt: new Date().toISOString(),
    });

    return { value, expiresInSeconds: 60 };
  }

  getApprovals(status?: string): StoredApproval[] {
    const list = Array.from(this.approvals.values());
    if (status) {
      return list.filter((a) => a.status === status);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  createApproval(data: {
    actionType: 'account.block' | 'account.unblock' | 'limit.change' | 'kyc.override' | 'payment.reversal';
    targetType: string;
    targetId: string;
    payload: Record<string, any>;
    reason: string;
    makerId: string;
  }): StoredApproval {
    const id = `appr-${Date.now().toString().slice(-6)}`;
    const staff = this.staffUsers.get(data.makerId);
    const makerName = staff ? staff.displayName : 'Staff Maker';

    const approval: StoredApproval = {
      id,
      actionType: data.actionType,
      targetType: data.targetType,
      targetId: data.targetId,
      payload: data.payload,
      reason: data.reason,
      status: 'pending',
      makerId: data.makerId,
      makerName,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    };

    this.approvals.set(id, approval);
    return approval;
  }

  decideApproval(id: string, checkerId: string, decision: 'approved' | 'rejected', note?: string): StoredApproval {
    const approval = this.approvals.get(id);
    if (!approval) throw new Error('Approval request not found');

    if (approval.makerId === checkerId) {
      throw new Error('Self-approval not allowed. Maker and checker must be different staff users.');
    }

    const checker = this.staffUsers.get(checkerId);
    approval.checkerId = checkerId;
    approval.checkerName = checker ? checker.displayName : 'Checker Staff';
    approval.status = decision;
    approval.decisionNote = note;
    approval.decidedAt = new Date().toISOString();

    this.approvals.set(id, approval);
    return { ...approval };
  }

  getMonitoringAlerts(status?: string, rule?: string): StoredMonitoringAlert[] {
    let list = Array.from(this.monitoringAlerts.values());
    if (status) list = list.filter((a) => a.status === status);
    if (rule) list = list.filter((a) => a.ruleCode === rule);
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  updateMonitoringAlert(id: string, update: { status?: 'open' | 'assigned' | 'closed_legitimate' | 'closed_false_positive' | 'escalated'; assigneeId?: string; resolutionNote?: string }): StoredMonitoringAlert {
    const alert = this.monitoringAlerts.get(id);
    if (!alert) throw new Error('Alert not found');

    if (update.status) alert.status = update.status;
    if (update.assigneeId) alert.assigneeId = update.assigneeId;
    if (update.resolutionNote) alert.resolutionNote = update.resolutionNote;
    alert.updatedAt = new Date().toISOString();

    this.monitoringAlerts.set(id, alert);
    return { ...alert };
  }

  getAuditLogs(filters?: { actorId?: string; action?: string; targetId?: string }): StoredAuditLog[] {
    let list = this.auditLogs;
    if (filters?.actorId) list = list.filter((l) => l.actorId === filters.actorId);
    if (filters?.action) list = list.filter((l) => l.action === filters.action);
    if (filters?.targetId) list = list.filter((l) => l.targetId === filters.targetId);
    return list;
  }

  appendAuditLog(entry: Omit<StoredAuditLog, 'id' | 'createdAt'>): StoredAuditLog {
    const record: StoredAuditLog = {
      ...entry,
      id: `aud-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.unshift(record);
    return record;
  }
}
