import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';
import { NotificationsController, PushTokensController } from './notifications.controller.js';
import { CommonModule } from '../../common/common.module.js';

@Module({
  imports: [CommonModule],
  controllers: [NotificationsController, PushTokensController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
