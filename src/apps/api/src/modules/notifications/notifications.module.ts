import { Module } from '@nestjs/common';
import { notificationsController } from './notifications.controller';
import { notificationsService } from './notifications.service';
import { notificationsRepository } from './notifications.repository';

@Module({
  controllers: [notificationsController],
  providers: [notificationsService, notificationsRepository],
  exports: [notificationsService],
})
export class notificationsModule {}
