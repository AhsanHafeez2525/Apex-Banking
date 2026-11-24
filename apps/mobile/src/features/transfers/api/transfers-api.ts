import { apiClient } from '@/services/api-client';
import {
  CreateTransferPayload,
  LimitsData,
  RailsData,
  Transfer,
  TransferQuote,
  TransferReceipt,
} from '../types';

export const transfersApi = {
  async getRails(): Promise<RailsData> {
    return apiClient.get<RailsData>('/v1/transfers/rails');
  },

  async getLimits(): Promise<LimitsData> {
    return apiClient.get<LimitsData>('/v1/limits');
  },

  async quoteTransfer(payload: {
    fromAccountId: string;
    rail: string;
    beneficiaryId?: string;
    toAccountId?: string;
    amount: { amount: string; currency: string };
  }): Promise<TransferQuote> {
    return apiClient.post<TransferQuote>('/v1/transfers/quote', payload);
  },

  async createTransfer(
    payload: CreateTransferPayload,
    headers?: {
      idempotencyKey?: string;
      challengeId?: string;
      deviceSignature?: string;
    },
  ): Promise<Transfer> {
    const customHeaders: Record<string, string> = {};
    if (headers?.idempotencyKey) {
      customHeaders['idempotency-key'] = headers.idempotencyKey;
    }
    if (headers?.challengeId) {
      customHeaders['x-challenge-id'] = headers.challengeId;
    }
    if (headers?.deviceSignature) {
      customHeaders['x-device-signature'] = headers.deviceSignature;
    }

    return apiClient.post<Transfer>('/v1/transfers', payload, {
      headers: customHeaders,
    });
  },

  async getTransfer(id: string): Promise<Transfer> {
    return apiClient.get<Transfer>(`/v1/transfers/${id}`);
  },

  async getReceipt(id: string): Promise<TransferReceipt> {
    return apiClient.get<TransferReceipt>(`/v1/transfers/${id}/receipt`);
  },

  async verifyTransferOtp(
    challengeId: string,
    code: string,
  ): Promise<{ status: string; challengeId: string }> {
    return apiClient.post(`/v1/challenges/${challengeId}/otp`, { code });
  },
};
