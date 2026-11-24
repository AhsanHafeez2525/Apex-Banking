export interface NotificationItem {
  id: string;
  type: string;
  category: 'transaction' | 'security' | 'info';
  title: string;
  body: string;
  deepLink?: string;
  readAt?: string | null;
  createdAt: string;
}

export interface NotificationSettings {
  transactionAlerts: { push: boolean; sms: boolean; mandatory: boolean };
  securityAlerts: { push: boolean; sms: boolean; mandatory: boolean };
  marketing: boolean;
}
