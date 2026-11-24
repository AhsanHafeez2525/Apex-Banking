export interface Bank {
  code: string;
  name: string;
  imd: string;
  rails: string[];
  active: boolean;
}

export interface Money {
  amount: string;
  currency: string;
}

export interface Beneficiary {
  id: string;
  rail: 'intra' | 'raast' | 'ibft';
  nickname: string;
  title: string;
  bankCode?: string;
  bankName?: string;
  maskedAccount: string;
  status: 'cooling' | 'active';
  coolingUntil?: string;
  coolingLimit?: Money;
  lastUsedAt?: string | null;
  createdAt: string;
}

export interface TitleFetchResult {
  titleFetchId: string;
  titleToken: string;
  title: string;
  maskedAccount: string;
  bank: {
    code: string;
    name: string;
  };
  rail: string;
  nameMatch: 'match' | 'partial' | 'mismatch' | 'not_checked';
  expiresAt: string;
  titleTokenExpiresIn: number;
}
