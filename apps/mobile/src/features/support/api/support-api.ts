import { apiClient } from '@/services/api-client';
import {
  FaqCategory,
  FaqItem,
  ComplaintCategory,
  Complaint,
  Branch,
} from '../types';

export const supportApi = {
  getFaqCategories: async (): Promise<FaqCategory[]> => {
    const res = await apiClient.get<FaqCategory[]>('/v1/faqs/categories');
    return Array.isArray(res) ? res : (res as any)?.data || [];
  },

  getFaqs: async (categoryId?: string, q?: string): Promise<FaqItem[]> => {
    const params: string[] = [];
    if (categoryId) params.push(`categoryId=${categoryId}`);
    if (q) params.push(`q=${encodeURIComponent(q)}`);
    const query = params.length ? `?${params.join('&')}` : '';
    const res = await apiClient.get<FaqItem[]>(`/v1/faqs${query}`);
    return Array.isArray(res) ? res : (res as any)?.data || [];
  },

  getComplaintCategories: async (): Promise<ComplaintCategory[]> => {
    const res = await apiClient.get<ComplaintCategory[]>('/v1/complaint-categories');
    return Array.isArray(res) ? res : (res as any)?.data || [];
  },

  createComplaint: async (data: {
    categoryId: string;
    subject: string;
    description: string;
    transactionId?: string;
  }): Promise<Complaint> => {
    const res = await apiClient.post<Complaint>('/v1/complaints', data);
    return (res as any)?.data || res;
  },

  getComplaints: async (): Promise<Complaint[]> => {
    const res = await apiClient.get<Complaint[]>('/v1/complaints');
    return Array.isArray(res) ? res : (res as any)?.data || [];
  },

  getComplaintById: async (id: string): Promise<Complaint> => {
    const res = await apiClient.get<Complaint>(`/v1/complaints/${id}`);
    return (res as any)?.data || res;
  },

  replyComplaint: async (id: string, body: string): Promise<Complaint> => {
    const res = await apiClient.post<Complaint>(`/v1/complaints/${id}/messages`, { body });
    return (res as any)?.data || res;
  },

  reopenComplaint: async (id: string): Promise<Complaint> => {
    const res = await apiClient.post<Complaint>(`/v1/complaints/${id}/reopen`, {});
    return (res as any)?.data || res;
  },

  getBranches: async (params?: {
    lat?: number;
    lng?: number;
    radiusKm?: number;
    type?: string;
    city?: string;
  }): Promise<Branch[]> => {
    const parts: string[] = [];
    if (params?.lat !== undefined) parts.push(`lat=${params.lat}`);
    if (params?.lng !== undefined) parts.push(`lng=${params.lng}`);
    if (params?.radiusKm) parts.push(`radiusKm=${params.radiusKm}`);
    if (params?.type) parts.push(`type=${params.type}`);
    if (params?.city) parts.push(`city=${encodeURIComponent(params.city)}`);
    const query = parts.length ? `?${parts.join('&')}` : '';
    const res = await apiClient.get<Branch[]>(`/v1/branches${query}`);
    return Array.isArray(res) ? res : (res as any)?.data || [];
  },

  getCities: async (): Promise<string[]> => {
    const res = await apiClient.get<string[]>('/v1/cities');
    return Array.isArray(res) ? res : (res as any)?.data || [];
  },
};
