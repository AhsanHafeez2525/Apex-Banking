import { Injectable } from '@nestjs/common';
import { notificationsRepository } from './notifications.repository';

@Injectable()
export class notificationsService {
  constructor(private readonly repository: notificationsRepository) {}
}
