import { apiClient } from '@/services/api-client';
import { NotificationItem, NotificationSettings } from '../types';

export const notificationsApi = {
  getNotifications: async (category?: string): Promise<NotificationItem[]> => {
    const q = category && category !== 'all' ? `?category=${category}` : '';
    const res = await apiClient.get<{ data: NotificationItem[] }>(`/v1/notifications${q}`);
    return (res as any)?.data || [];
  },

  getUnreadCount: async (): Promise<number> => {
    try {
      const res = await apiClient.get<{ unreadCount: number }>('/v1/notifications/unread-count');
      return (res as any)?.unreadCount ?? 0;
    } catch {
      return 0;
    }
  },

  markRead: async (id: string): Promise<NotificationItem> => {
    const res = await apiClient.post<NotificationItem>(`/v1/notifications/${id}/read`, {});
    return (res as any)?.data || res;
  },

  markAllRead: async (): Promise<{ count: number }> => {
    const res = await apiClient.post<{ count: number }>('/v1/notifications/read-all', {});
    return (res as any)?.data || res;
  },

  getSettings: async (): Promise<NotificationSettings> => {
    const res = await apiClient.get<NotificationSettings>('/v1/notification-settings');
    return (res as any)?.data || res;
  },
};
