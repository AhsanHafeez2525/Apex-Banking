import { Injectable } from '@nestjs/common';

@Injectable()
export class OutboxRelay {
  async poll(): Promise<void> {
    // TODO: poll outbox table and publish to event bus
  }
}
