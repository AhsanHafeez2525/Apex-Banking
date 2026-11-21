export interface AccountBalances {
  available: {
    amount: string;
    currency: string;
  };
  ledger: {
    amount: string;
    currency: string;
  };
  asOf: string;
}

export interface AccountFlags {
  outgoingBlocked: boolean;
  coolingOffUntil: string | null;
}

export interface Account {
  id: string;
  productCode: string;
  name: string;
  maskedIban: string;
  currency: string;
  status: string;
  balances: AccountBalances;
  flags: AccountFlags;
}

export interface TransactionCounterparty {
  name: string;
  maskedAccount?: string;
  consumerNumber?: string;
  bank?: string;
}

export interface TransactionCategory {
  key: string;
  label: string;
}

export interface Transaction {
  id: string;
  occurredAt: string;
  direction: 'credit' | 'debit';
  amount: {
    amount: string;
    currency: string;
  };
  counterparty: TransactionCounterparty;
  description: string;
  rail: string;
  type: string;
  category: TransactionCategory;
  status: string;
}

export interface TransactionDetail extends Transaction {
  fee?: {
    amount: string;
    currency: string;
  };
  references: {
    rrn?: string;
    stan?: string;
    aggregatorRef?: string;
  };
  timeline: Array<{
    status: string;
    at: string;
  }>;
  receiptAvailable: boolean;
}
