export enum CardStatus {
  REQUESTED = 'REQUESTED',
  ACTIVE = 'ACTIVE',
  FROZEN = 'FROZEN',
  BLOCKED = 'BLOCKED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

export const CardTransitions: Record<CardStatus, CardStatus[]> = {
  [CardStatus.REQUESTED]: [CardStatus.ACTIVE, CardStatus.CANCELLED],
  [CardStatus.ACTIVE]: [CardStatus.FROZEN, CardStatus.BLOCKED, CardStatus.EXPIRED, CardStatus.CANCELLED],
  [CardStatus.FROZEN]: [CardStatus.ACTIVE, CardStatus.BLOCKED, CardStatus.CANCELLED],
  [CardStatus.BLOCKED]: [CardStatus.CANCELLED],
  [CardStatus.EXPIRED]: [],
  [CardStatus.CANCELLED]: [],
};
