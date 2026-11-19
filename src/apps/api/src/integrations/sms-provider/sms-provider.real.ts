import { Injectable } from '@nestjs/common';
import { sms-providerAdapter } from './sms-provider.adapter';

@Injectable()
export class sms-providerRealAdapter implements sms-providerAdapter {
  // TODO: implement real adapter
}
