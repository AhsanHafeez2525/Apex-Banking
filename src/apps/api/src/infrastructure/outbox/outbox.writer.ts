import { Injectable } from '@nestjs/common';

@Injectable()
export class OutboxWriter {
  async write(_tx: unknown, _eventType: string, _payload: Record<string, unknown>): Promise<void> {
    // TODO: insert into outbox table within the same transaction
  }
}
