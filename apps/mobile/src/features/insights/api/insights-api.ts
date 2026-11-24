import { apiClient } from '@/services/api-client';
import { MonthlyInsightsSummary, InsightCategoryMeta } from '../types';

export const insightsApi = {
  getAvailableMonths: async (): Promise<string[]> => {
    const res = await apiClient.get<{ data: string[] }>('/v1/insights/months');
    return (res as any)?.data || ['2026-11', '2026-10', '2026-09'];
  },

  getCategories: async (): Promise<InsightCategoryMeta[]> => {
    const res = await apiClient.get<InsightCategoryMeta[]>('/v1/categories');
    return Array.isArray(res) ? res : (res as any)?.data || [];
  },

  getMonthlySummary: async (month?: string): Promise<MonthlyInsightsSummary> => {
    const query = month ? `?month=${month}` : '';
    const res = await apiClient.get<MonthlyInsightsSummary>(`/v1/insights/monthly${query}`);
    return (res as any)?.data || res;
  },

  recategoriseTransaction: async (
    transactionId: string,
    category: string,
    applyToMerchant: boolean = true,
  ): Promise<{ id: string; category: string; source: string }> => {
    const res = await apiClient.patch<{ id: string; category: string; source: string }>(
      `/v1/transactions/${transactionId}/category`,
      { category, applyToMerchant },
    );
    return (res as any)?.data || res;
  },
};
