export type Currency = 'PKR' | 'USD' | 'GBP';

export interface MoneyAmount {
  minorUnits: bigint;
  currency: Currency;
}

export type TransactionStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'reversed';

export type KycStatus = 'not_started' | 'documents_submitted' | 'under_review' | 'approved' | 'rejected';

export type CardStatus = 'inactive' | 'active' | 'frozen' | 'blocked' | 'expired';

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
}
