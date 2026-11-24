export type CardStatus = 'inactive' | 'active' | 'frozen' | 'blocked_lost' | 'expired';

export interface CardLimitItem {
  amount: {
    amount: string;
    currency: string;
  };
  max: {
    amount: string;
    currency: string;
  };
}

export interface CardControls {
  ecommerce: boolean;
  international: boolean;
  limits: {
    atm: CardLimitItem;
    pos: CardLimitItem;
    ecommerce: CardLimitItem;
  };
}

export interface CardReplacement {
  reference: string;
  reason: 'lost' | 'stolen' | 'damaged';
  status: 'requested' | 'in_production' | 'dispatched' | 'delivered';
  etaDays: number;
  deliveryAddress?: string;
  createdAt: string;
}

export interface DebitCard {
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
  status: CardStatus;
  pendingOperation: string | null;
  controls: CardControls;
  replacement: CardReplacement | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateCardControlsRequest {
  ecommerce?: boolean;
  international?: boolean;
  atmLimit?: { amount: string };
  posLimit?: { amount: string };
  ecommerceLimit?: { amount: string };
}

export interface PinSession {
  cardId: string;
  sessionUrl: string;
  sessionToken: string;
  expiresAt: string;
}

export interface ReportLostRequest {
  reason: 'lost' | 'stolen' | 'damaged';
  deliveryAddressId?: string;
}
