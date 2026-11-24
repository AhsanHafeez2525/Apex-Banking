import { apiClient } from '@/services/api-client';
import {
  Biller,
  BillerCategory,
  BillInquiry,
  BillPayment,
  BillReceipt,
  SavedBiller,
  TopupResult,
} from '../types';

function generateClientUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const billsApi = {
  // Categories & Catalogue
  async getCategories(): Promise<BillerCategory[]> {
    return apiClient.get<BillerCategory[]>('/v1/biller-categories');
  },

  async getBillers(category?: string, query?: string): Promise<{ billers: Biller[]; serviceStatus: string }> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (query) params.append('q', query);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return apiClient.get<{ billers: Biller[]; serviceStatus: string }>(`/v1/billers${qs}`);
  },

  async getBillerById(id: string): Promise<Biller> {
    return apiClient.get<Biller>(`/v1/billers/${id}`);
  },

  // Bill Inquiry
  async inquireBill(billerId: string, consumerNo: string): Promise<BillInquiry> {
    return apiClient.post<BillInquiry>('/v1/bills/inquiry', {
      billerId,
      consumerNo,
    });
  },

  // Pay Bill
  async payBill(
    payload: {
      inquiryRef: string;
      fromAccountId: string;
      amount: { amount: string; currency: string };
      challengeId?: string;
    },
    idempotencyKey?: string,
  ): Promise<BillPayment> {
    const key = idempotencyKey || generateClientUuid();
    return apiClient.post<BillPayment>(
      '/v1/bills/payments',
      payload,
      {
        headers: {
          'Idempotency-Key': key,
          'X-Device-Signature': 'mock-sig-secure-enclave',
        },
      },
    );
  },

  async getPaymentById(id: string): Promise<BillPayment> {
    return apiClient.get<BillPayment>(`/v1/bills/payments/${id}`);
  },

  async getReceipt(id: string): Promise<BillReceipt> {
    return apiClient.get<BillReceipt>(`/v1/bills/payments/${id}/receipt`);
  },

  // Mobile Top-up
  async topup(
    payload: {
      billerId: string;
      msisdn: string;
      amount: { amount: string; currency: string };
      fromAccountId: string;
      challengeId?: string;
    },
    idempotencyKey?: string,
  ): Promise<TopupResult> {
    const key = idempotencyKey || generateClientUuid();
    return apiClient.post<TopupResult>(
      '/v1/topups',
      payload,
      {
        headers: {
          'Idempotency-Key': key,
          'X-Device-Signature': 'mock-sig-secure-enclave',
        },
      },
    );
  },

  // Saved Billers
  async getSavedBillers(): Promise<SavedBiller[]> {
    return apiClient.get<SavedBiller[]>('/v1/saved-billers');
  },

  async saveBiller(payload: {
    billerId: string;
    consumerNo: string;
    nickname: string;
  }): Promise<SavedBiller> {
    return apiClient.post<SavedBiller>('/v1/saved-billers', payload);
  },

  async deleteSavedBiller(id: string): Promise<{ success: boolean; id: string }> {
    return apiClient.delete<{ success: boolean; id: string }>(`/v1/saved-billers/${id}`);
  },
};
