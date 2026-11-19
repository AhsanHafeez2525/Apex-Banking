import { Injectable } from '@nestjs/common';
import { createHmac } from 'crypto';

@Injectable()
export class HmacService {
  hash(data: string, key: string): string {
    return createHmac('sha256', key).update(data).digest('hex');
  }
}
