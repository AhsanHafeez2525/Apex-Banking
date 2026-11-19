export enum TransferStatus {
  INITIATED = 'INITIATED',
  PENDING_CHALLENGE = 'PENDING_CHALLENGE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REVERSED = 'REVERSED',
}

export const TransferTransitions: Record<TransferStatus, TransferStatus[]> = {
  [TransferStatus.INITIATED]: [TransferStatus.PENDING_CHALLENGE, TransferStatus.PROCESSING],
  [TransferStatus.PENDING_CHALLENGE]: [TransferStatus.PROCESSING, TransferStatus.FAILED],
  [TransferStatus.PROCESSING]: [TransferStatus.COMPLETED, TransferStatus.FAILED],
  [TransferStatus.COMPLETED]: [TransferStatus.REVERSED],
  [TransferStatus.FAILED]: [],
  [TransferStatus.REVERSED]: [],
};
