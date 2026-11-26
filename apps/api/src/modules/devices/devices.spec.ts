import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';
import { DevicesService } from './devices.service.js';

describe('DevicesService (Testing & Security Specifications - 03)', () => {
  let db: InMemoryDbService;
  let service: DevicesService;

  beforeEach(() => {
    db = new InMemoryDbService();
    service = new DevicesService(db);
  });

  describe('Device Registration & Binding (TC-BE-DEV-01)', () => {
    it('registers hardware-bound device with public key and generates PIN challenge nonce', async () => {
      const res = await service.registerDevice({
        deviceId: 'device-iphone-16-pro',
        platform: 'ios',
        model: 'iPhone 16 Pro',
        osVersion: 'iOS 18.2',
        appVersion: '1.4.0',
        publicKey: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA3f...',
      });

      expect(res.deviceId).toBe('device-iphone-16-pro');
      expect(res.status).toBe('pending_pin');
      expect(res.pinChallenge.nonce).toBeDefined();
      expect(res.pinChallenge.expiresIn).toBe(120);

      const stored = await service.getDevice('device-iphone-16-pro');
      expect(stored).toBeDefined();
      expect(stored?.platform).toBe('ios');
      expect(stored?.status).toBe('pending_pin');
    });
  });
});
