export type StatementStatus = 'available' | 'queued' | 'generating' | 'ready' | 'failed' | 'expired';

export interface StatementItem {
  id: string;
  accountId: string;
  month: string; // YYYY-MM
  status: StatementStatus;
  openingBalance: string;
  closingBalance: string;
  totalCredits: string;
  totalDebits: string;
  currency: string;
  generatedAt?: string;
  sizeBytes?: number;
}

export interface StatementDownloadInfo {
  url: string;
  expiresIn: number;
  contentType: string;
  sizeBytes: number;
}

export interface StatementDetail {
  statementId: string;
  accountId: string;
  month: string;
  status: StatementStatus;
  download?: StatementDownloadInfo;
  generatedAt?: string;
}

export interface RequestStatementResponse {
  statementId: string;
  status: StatementStatus;
  period: {
    from: string;
    to: string;
  };
  message?: string;
}
