export enum KycStatus {
  NOT_STARTED = 'NOT_STARTED',
  DOCUMENTS_SUBMITTED = 'DOCUMENTS_SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export const KycTransitions: Record<KycStatus, KycStatus[]> = {
  [KycStatus.NOT_STARTED]: [KycStatus.DOCUMENTS_SUBMITTED],
  [KycStatus.DOCUMENTS_SUBMITTED]: [KycStatus.UNDER_REVIEW],
  [KycStatus.UNDER_REVIEW]: [KycStatus.APPROVED, KycStatus.REJECTED],
  [KycStatus.APPROVED]: [],
  [KycStatus.REJECTED]: [KycStatus.DOCUMENTS_SUBMITTED],
};
