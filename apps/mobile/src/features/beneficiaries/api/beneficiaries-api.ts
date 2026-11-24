import { apiClient } from '@/services/api-client';
import { Bank, Beneficiary, TitleFetchResult } from '../types';

export const beneficiariesApi = {
  async getBanks(): Promise<Bank[]> {
    const res = await apiClient.get<{ data: Bank[] }>('/v1/banks');
    return res.data;
  },

  async fetchTitle(payload: {
    rail: 'intra' | 'raast' | 'ibft';
    accountOrRaastId: string;
    bankCode?: string;
    expectedName?: string;
  }): Promise<TitleFetchResult> {
    return apiClient.post<TitleFetchResult>('/v1/title-fetch', payload);
  },

  async getBeneficiaries(params?: { rail?: string; q?: string }): Promise<Beneficiary[]> {
    const query = new URLSearchParams();
    if (params?.rail && params.rail !== 'all') query.append('rail', params.rail);
    if (params?.q) query.append('q', params.q);

    const qs = query.toString();
    const endpoint = `/v1/beneficiaries${qs ? `?${qs}` : ''}`;
    const res = await apiClient.get<{ data: Beneficiary[] }>(endpoint);
    return res.data;
  },

  async getBeneficiary(id: string): Promise<Beneficiary> {
    return apiClient.get<Beneficiary>(`/v1/beneficiaries/${id}`);
  },

  async createBeneficiary(
    payload: {
      titleToken?: string;
      titleFetchId?: string;
      nickname: string;
    },
    headers?: {
      challengeId?: string;
      idempotencyKey?: string;
    },
  ): Promise<Beneficiary> {
    const customHeaders: Record<string, string> = {};
    if (headers?.challengeId) {
      customHeaders['x-challenge-id'] = headers.challengeId;
    }
    if (headers?.idempotencyKey) {
      customHeaders['idempotency-key'] = headers.idempotencyKey;
    }

    return apiClient.post<Beneficiary>('/v1/beneficiaries', payload, {
      headers: customHeaders,
    });
  },

  async updateNickname(id: string, nickname: string): Promise<Beneficiary> {
    return apiClient.patch<Beneficiary>(`/v1/beneficiaries/${id}`, { nickname });
  },

  async deleteBeneficiary(id: string): Promise<void> {
    return apiClient.delete(`/v1/beneficiaries/${id}`);
  },

  async verifyChallengeOtp(challengeId: string, code: string): Promise<{ status: string; challengeId: string }> {
    return apiClient.post(`/v1/challenges/${challengeId}/otp`, { code });
  },
};
