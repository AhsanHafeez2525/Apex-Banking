import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';
import { MessagingService } from '../messaging/messaging.service.js';
import { OnboardingService } from './onboarding.service.js';

describe('OnboardingService (Testing & Security Specifications)', () => {
  let db: InMemoryDbService;
  let messaging: MessagingService;
  let service: OnboardingService;

  beforeEach(() => {
    db = new InMemoryDbService();
    messaging = new MessagingService();
    service = new OnboardingService(db, messaging);
  });

  describe('OTP Generation & Resend (ONB-1 / TC-BE-OTP-01)', () => {
    it('generates a 6-digit OTP challenge with 120s expiry and HMAC security', async () => {
      const result = await service.sendOtp({
        phone: '+923001234567',
        purpose: 'onboarding',
      });

      expect(result.challengeId).toBeDefined();
      expect(result.codeLength).toBe(6);
      expect(result.expiresIn).toBe(120);
      expect(result.resendAfter).toBe(60);

      const stored = db.getOtpChallenge(result.challengeId);
      expect(stored).toBeDefined();
      expect(stored?.codeHmac).toBeDefined();
      expect(stored?.codeHmac).toHaveLength(64); // sha256 hex
    });

    it('enforces 60-second cooldown before allowing resend (TC-BE-OTP-09)', async () => {
      const first = await service.sendOtp({
        phone: '+923001234567',
      });

      await expect(
        service.sendOtp({
          phone: '+923001234567',
          challengeId: first.challengeId,
        }),
      ).rejects.toThrow('Please wait');
    });

    it('enforces rate limit of maximum 3 OTP sends per hour (TC-BE-OTP-10)', async () => {
      // Simulate 3 sends recorded in recent sends
      const phone = '+923009998877';
      await service.sendOtp({ phone });
      await service.sendOtp({ phone });
      await service.sendOtp({ phone });

      // 4th send within the hour should fail with 429
      await expect(service.sendOtp({ phone })).rejects.toThrow('Maximum 3 OTP requests allowed per hour');
    });
  });

  describe('OTP Verification & Lockout (ONB-1 / TC-BE-OTP-02..06)', () => {
    it('verifies correct OTP and returns onboarding token (TC-BE-OTP-02 / TC-BE-OTP-20)', async () => {
      // 1. Existing customer returns next: 'login' (TC-BE-OTP-20)
      const challengeExisting = await service.sendOtp({
        phone: '+923001234567',
      });
      const storedExisting = db.getOtpChallenge(challengeExisting.challengeId);
      const resExisting = await service.verifyOtp({
        challengeId: challengeExisting.challengeId,
        phone: '+923001234567',
        code: storedExisting!.code,
      });
      expect(resExisting.onboardingToken).toBeDefined();
      expect(resExisting.next).toBe('login');
      expect(resExisting.expiresIn).toBe(1800);

      // 2. New phone returns next: 'kyc' (TC-BE-OTP-02)
      const newPhone = '+923008881122';
      const challengeNew = await service.sendOtp({
        phone: newPhone,
      });
      const storedNew = db.getOtpChallenge(challengeNew.challengeId);
      const resNew = await service.verifyOtp({
        challengeId: challengeNew.challengeId,
        phone: newPhone,
        code: storedNew!.code,
      });
      expect(resNew.onboardingToken).toBeDefined();
      expect(resNew.next).toBe('kyc');
      expect(resNew.expiresIn).toBe(1800);

      // Single-use challenge is consumed
      expect(db.getOtpChallenge(challengeNew.challengeId)).toBeUndefined();
    });

    it('tracks failed attempts and enforces 15-minute lockout after 3 incorrect attempts (TC-BE-OTP-06)', async () => {
      const challenge = await service.sendOtp({
        phone: '+923001112233',
      });

      // 1st incorrect attempt
      await expect(
        service.verifyOtp({
          challengeId: challenge.challengeId,
          phone: '+923001112233',
          code: '000000',
        }),
      ).rejects.toThrow('2 attempt(s) remaining');

      // 2nd incorrect attempt
      await expect(
        service.verifyOtp({
          challengeId: challenge.challengeId,
          phone: '+923001112233',
          code: '000000',
        }),
      ).rejects.toThrow('1 attempt(s) remaining');

      // 3rd incorrect attempt -> 15 min lock
      await expect(
        service.verifyOtp({
          challengeId: challenge.challengeId,
          phone: '+923001112233',
          code: '000000',
        }),
      ).rejects.toThrow('locked for 15 minutes');

      // Phone is now locked
      const lock = db.isPhoneLocked('+923001112233');
      expect(lock.locked).toBe(true);
      expect(lock.retryAfterSeconds).toBeGreaterThan(0);
    });
  });
});
