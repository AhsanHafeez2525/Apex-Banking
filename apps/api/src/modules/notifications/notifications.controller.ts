import { Controller, Get, Post, Delete, Param, Body, Query } from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';
import { NotificationQueryDto } from './dto/notification-query.dto.js';
import { RegisterPushTokenDto } from './dto/register-push-token.dto.js';

@Controller('v1')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('notifications')
  getNotifications(@Query() query: NotificationQueryDto) {
    return this.notificationsService.getNotifications('cust-hamza-01', query.category);
  }

  @Get('notifications/unread-count')
  getUnreadCount() {
    return this.notificationsService.getUnreadCount('cust-hamza-01');
  }

  @Post('notifications/:id/read')
  markRead(@Param('id') id: string) {
    return this.notificationsService.markRead(id, 'cust-hamza-01');
  }

  @Post('notifications/read-all')
  markAllRead() {
    return this.notificationsService.markAllRead('cust-hamza-01');
  }

  @Get('notification-settings')
  getSettings() {
    return this.notificationsService.getSettings();
  }
}

@Controller('v1/push-tokens')
export class PushTokensController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  register(@Body() dto: RegisterPushTokenDto) {
    return this.notificationsService.registerPushToken('cust-hamza-01', dto);
  }

  @Delete('current')
  deleteCurrent() {
    return this.notificationsService.deleteCurrentPushToken('cust-hamza-01');
  }
}
