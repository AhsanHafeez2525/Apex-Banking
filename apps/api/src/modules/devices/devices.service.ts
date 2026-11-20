import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import { InMemoryDbService, StoredDevice } from '../../common/data/in-memory-db.service.js';
import { RegisterDeviceDto, RegisterDeviceResponseDto } from './dto/register-device.dto.js';

@Injectable()
export class DevicesService {
  constructor(private readonly db: InMemoryDbService) {}

  async registerDevice(dto: RegisterDeviceDto): Promise<RegisterDeviceResponseDto> {
    const nonce = crypto.randomBytes(16).toString('hex');

    const device: StoredDevice = {
      deviceId: dto.deviceId,
      platform: dto.platform,
      model: dto.model,
      osVersion: dto.osVersion,
      appVersion: dto.appVersion,
      publicKey: dto.publicKey,
      status: 'pending_pin',
    };

    this.db.saveDevice(device);

    return {
      deviceId: dto.deviceId,
      status: 'pending_pin',
      pinChallenge: {
        nonce,
        expiresIn: 120,
      },
    };
  }

  async getDevice(deviceId: string): Promise<StoredDevice | undefined> {
    return this.db.getDevice(deviceId);
  }
}
