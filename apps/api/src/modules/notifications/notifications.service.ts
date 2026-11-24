import { Injectable, NotFoundException } from '@nestjs/common';
import { InMemoryDbService, StoredNotification, StoredPushToken } from '../../common/data/in-memory-db.service.js';
import { RegisterPushTokenDto } from './dto/register-push-token.dto.js';

@Injectable()
export class NotificationsService {
  constructor(private readonly db: InMemoryDbService) {}

  getNotifications(customerId: string = 'cust-hamza-01', category?: string): { data: StoredNotification[]; nextCursor: string | null } {
    const data = this.db.getNotifications(customerId, category);
    return { data, nextCursor: null };
  }

  getUnreadCount(customerId: string = 'cust-hamza-01'): { unreadCount: number } {
    const unreadCount = this.db.getUnreadNotificationCount(customerId);
    return { unreadCount };
  }

  markRead(id: string, customerId: string = 'cust-hamza-01'): StoredNotification {
    try {
      return this.db.markNotificationRead(id, customerId);
    } catch (err: any) {
      throw new NotFoundException(err.message || 'Notification not found');
    }
  }

  markAllRead(customerId: string = 'cust-hamza-01'): { count: number; message: string } {
    const count = this.db.markAllNotificationsRead(customerId);
    return { count, message: 'All notifications marked as read' };
  }

  registerPushToken(customerId: string = 'cust-hamza-01', dto: RegisterPushTokenDto): StoredPushToken {
    return this.db.registerPushToken(customerId, dto);
  }

  deleteCurrentPushToken(customerId: string = 'cust-hamza-01'): { success: boolean } {
    const deleted = this.db.deletePushToken(customerId);
    return { success: deleted };
  }

  getSettings(): any {
    return this.db.getNotificationSettings();
  }
}
