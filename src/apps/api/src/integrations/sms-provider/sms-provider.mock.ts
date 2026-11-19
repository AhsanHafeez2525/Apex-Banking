import { Injectable } from '@nestjs/common';
import { sms-providerAdapter } from './sms-provider.adapter';

@Injectable()
export class sms-providerMockAdapter implements sms-providerAdapter {
  // TODO: implement mock adapter
}
