import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';
import { KycService } from './kyc.service.js';
import { NadraMockService } from './services/nadra-mock.service.js';
import { OcrService } from './services/ocr.service.js';

describe('KycService (Testing & Security Specifications - 02)', () => {
  let db: InMemoryDbService;
  let ocr: OcrService;
  let nadra: NadraMockService;
  let service: KycService;

  beforeEach(() => {
    db = new InMemoryDbService();
    ocr = new OcrService();
    nadra = new NadraMockService();
    service = new KycService(db, ocr, nadra);
  });

  describe('KYC Case Initialization', () => {
    it('creates a new KYC case when supplied a valid onboarding token', async () => {
      // Seed an active onboarding session
      const session = {
        sessionId: 'sess-test-01',
        onboardingToken: 'ob-token-12345',
        phone: '+923001234567',
        status: 'phone_verified' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      db.saveOnboardingSession(session);

      const res = await service.initKyc({ onboardingToken: 'ob-token-12345' });
      expect(res.caseId).toBeDefined();
      expect(res.status).toBe('started');
      expect(res.requiredDocuments).toHaveLength(3);
    });

    it('rejects initialization with 401 when token is invalid or expired', async () => {
      await expect(
        service.initKyc({ onboardingToken: 'non-existent-token' }),
      ).rejects.toThrow('Invalid or expired onboardingToken');
    });
  });

  describe('NADRA Biometric Verification (TC-BE-KYC-01)', () => {
    it('approves customer when CNIC and citizen credentials match NADRA repository', async () => {
      const session = {
        sessionId: 'sess-test-02',
        onboardingToken: 'ob-token-67890',
        phone: '+923001234567',
        status: 'phone_verified' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      db.saveOnboardingSession(session);
      const kycInit = await service.initKyc({ onboardingToken: 'ob-token-67890' });

      const nadraResult = await service.verifyNadra({
        caseId: kycInit.caseId,
        cnic: '35201-1234567-9',
        name: 'Muhammad Hamza',
        dob: '1995-04-12',
        issueDate: '2020-05-15',
      });

      expect(nadraResult.caseId).toBe(kycInit.caseId);
      expect(nadraResult.status).toBe('approved');
      expect(nadraResult.matchScore).toBeGreaterThanOrEqual(90);
    });
  });
});
