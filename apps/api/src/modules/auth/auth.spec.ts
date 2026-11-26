import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';
import { MessagingService } from '../messaging/messaging.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService (Testing & Security Specifications - 04)', () => {
  let db: InMemoryDbService;
  let messaging: MessagingService;
  let service: AuthService;

  beforeEach(() => {
    db = new InMemoryDbService();
    messaging = new MessagingService();
    service = new AuthService(db, messaging);
  });

  describe('PIN Policy & Entropy Validation (SEC-04)', () => {
    it('rejects repetitive PINs (e.g. 111111)', () => {
      expect(() => service.validatePinRules('111111')).toThrow('Repetitive digits');
      expect(() => service.validatePinRules('999999')).toThrow('Repetitive digits');
    });

    it('rejects sequential ascending and descending PINs (e.g. 123456, 654321)', () => {
      expect(() => service.validatePinRules('123456')).toThrow('Sequential numbers');
      expect(() => service.validatePinRules('654321')).toThrow('Sequential numbers');
    });

    it('accepts strong high-entropy 6-digit PIN', () => {
      expect(() => service.validatePinRules('839201')).not.toThrow();
      expect(() => service.validatePinRules('491823')).not.toThrow();
    });
  });

  describe('PIN Registration & Storage (TC-BE-PIN-01)', () => {
    it('sets hashed PIN for customer with registered device', async () => {
      const device = {
        deviceId: 'device-test-01',
        platform: 'android' as const,
        model: 'Pixel 9',
        osVersion: 'Android 15',
        appVersion: '1.0.0',
        status: 'pending_pin' as const,
      };
      db.saveDevice(device);

      const customer = {
        id: 'cust-pending-01',
        phone: '+923001234567',
        status: 'pending_activation' as const,
        kycStatus: 'approved' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (db as any).customers.set(customer.id, customer);

      const res = await service.setPin({
        deviceId: 'device-test-01',
        pin: '839201',
        confirmPin: '839201',
      });

      expect(res.accessToken).toBeDefined();
      expect(res.refreshToken).toBeDefined();
      expect(res.customer).toBeDefined();
    });
  });
});
