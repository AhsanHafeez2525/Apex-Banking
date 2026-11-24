export interface BillerCategory {
  id: string;
  name: string;
  iconKey: string;
  order: number;
}

export interface Biller {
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
}

export interface BillInquiry {
  inquiryRef: string;
  biller: {
    id: string;
    name: string;
    fullName: string;
    category: string;
    consumerNoLabel: string;
  };
  consumerNo: string;
  consumerNoMasked: string;
  customerName: string;
  status: 'unpaid' | 'paid' | 'overdue' | 'partially_paid';
  amountDue: { amount: string; currency: string };
  amountAfterDue: { amount: string; currency: string };
  dueDate: string;
  billingMonth: string;
  partialAllowed: boolean;
  expiresAt: string;
}

export interface BillPayment {
  paymentId: string;
  status: 'completed' | 'pending' | 'failed';
  aggregatorRef: string;
  stan: string;
  inquiryRef: string;
  biller: {
    id: string;
    name: string;
    fullName: string;
    category: string;
  };
  consumerNo: string;
  consumerNoMasked: string;
  customerName: string;
  amount: { amount: string; currency: string };
  fee: { amount: string; currency: string };
  totalDebit: { amount: string; currency: string };
  fromAccount: {
    id: string;
    maskedIban: string;
  };
  createdAt: string;
  completedAt?: string;
}

export interface BillReceipt {
  receiptId: string;
  paymentId: string;
  status: 'completed' | 'pending' | 'failed';
  rail: string;
  billerName: string;
  billerFullName: string;
  category: string;
  consumerNo: string;
  consumerNoMasked: string;
  customerName: string;
  amount: { amount: string; currency: string };
  fee: { amount: string; currency: string };
  totalDebit: { amount: string; currency: string };
  fromAccountMasked: string;
  aggregatorRef: string;
  stan: string;
  timestampPkt: string;
  createdAt: string;
}

export interface TopupResult {
  topupId: string;
  status: 'completed' | 'pending' | 'failed';
  aggregatorRef: string;
  stan: string;
  operator: string;
  msisdn: string;
  amount: { amount: string; currency: string };
  fee: { amount: string; currency: string };
  totalDebit: { amount: string; currency: string };
  fromAccount: {
    id: string;
    maskedIban: string;
  };
  createdAt: string;
  completedAt?: string;
}

export interface SavedBiller {
  id: string;
  billerId: string;
  biller: {
    id: string;
    name: string;
    fullName: string;
    category: string;
    consumerNoLabel: string;
    logoKey?: string;
    status: string;
  };
  consumerNo: string;
  consumerNoMasked: string;
  nickname: string;
  lastPaidAt?: string;
  lastAmount?: string;
  createdAt: string;
  updatedAt: string;
}
