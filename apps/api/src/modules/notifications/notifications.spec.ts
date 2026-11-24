import { describe, it, expect, beforeEach } from 'vitest';
import { NotificationsService } from './notifications.service.js';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let db: InMemoryDbService;

  beforeEach(() => {
    db = new InMemoryDbService();
    service = new NotificationsService(db);
  });

  it('should return inbox notifications with newest first (NOT-2)', () => {
    const res = service.getNotifications('cust-hamza-01');
    expect(res.data.length).toBeGreaterThan(0);
    expect(res.data[0].id).toBe('notif-001');
  });

  it('should return unread count', () => {
    const res = service.getUnreadCount('cust-hamza-01');
    expect(res.unreadCount).toBe(2);
  });

  it('should mark single notification as read', () => {
    const updated = service.markRead('notif-001', 'cust-hamza-01');
    expect(updated.readAt).toBeDefined();
    const count = service.getUnreadCount('cust-hamza-01');
    expect(count.unreadCount).toBe(1);
  });

  it('should mark all notifications as read', () => {
    const res = service.markAllRead('cust-hamza-01');
    expect(res.count).toBe(2);
    const count = service.getUnreadCount('cust-hamza-01');
    expect(count.unreadCount).toBe(0);
  });

  it('should register push token and delete on logout', () => {
    const token = service.registerPushToken('cust-hamza-01', {
      token: 'ExponentPushToken[xxxxxxxxxxxxxx]',
      provider: 'expo',
      platform: 'ios',
      appVersion: '1.0.0',
    });
    expect(token.status).toBe('active');

    const deleted = service.deleteCurrentPushToken('cust-hamza-01');
    expect(deleted.success).toBe(true);
  });
});
