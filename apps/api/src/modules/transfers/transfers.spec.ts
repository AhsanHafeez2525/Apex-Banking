import { Test, TestingModule } from '@nestjs/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { TransfersService } from './transfers.service.js';
import { TransfersController } from './transfers.controller.js';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';

describe('TransfersModule (Backend 08, Limits, Receipts & TRF-1..6)', () => {
  let service: TransfersService;
  let controller: TransfersController;
  let db: InMemoryDbService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransfersController],
      providers: [TransfersService, InMemoryDbService],
    }).compile();

    service = module.get<TransfersService>(TransfersService);
    controller = module.get<TransfersController>(TransfersController);
    db = module.get<InMemoryDbService>(InMemoryDbService);
  });

  it('should list enabled rails and SBP purpose codes', () => {
    const res = controller.getRails();
    expect(res.rails).toBeDefined();
    expect(res.rails.some((r) => r.rail === 'raast')).toBe(true);
    expect(res.rails.some((r) => r.rail === 'ibft')).toBe(true);

    expect(res.purposeCodes).toBeDefined();
    expect(res.purposeCodes.some((p) => p.code === '0350')).toBe(true);
  });

  it('should get dynamic regulatory limits (DI-14, DI-32)', () => {
    const res = controller.getLimits();
    expect(res.daily.total).toBe('500000.00');
    expect(res.daily.remaining).toBe('380000.00');
    expect(res.coolingOff.total).toBe('25000.00');
    expect(res.otpChallengeThreshold).toBe('100000.00');
  });

  it('should calculate zero-fee quote with remaining limits', () => {
    const quote = controller.quoteTransfer({
      fromAccountId: 'acc-0193f-current',
      rail: 'raast',
      beneficiaryId: 'ben-0193-fatima',
      amount: { amount: '5000.00', currency: 'PKR' },
    });

    expect(quote.fee.amount).toBe('0.00');
    expect(quote.totalDebit.amount).toBe('5000.00');
    expect(quote.requiresOtpChallenge).toBe(false);
  });

  it('should reject transfers exceeding cooling-off limit for new payees (TC-TRF-11, DI-14)', async () => {
    // Usman Khan is in cooling-off with Rs 25,000 cap
    await expect(
      controller.createTransfer({
        fromAccountId: 'acc-0193f-current',
        rail: 'raast',
        beneficiaryId: 'ben-0193-usman',
        amount: { amount: '45000.00', currency: 'PKR' },
        purposeCode: '0350',
      }),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('should enforce OTP step-up challenge for transfers >= Rs 100,000 (TC-TRF-10, DI-15)', async () => {
    try {
      await controller.createTransfer({
        fromAccountId: 'acc-0193f-current',
        rail: 'raast',
        beneficiaryId: 'ben-0193-fatima',
        amount: { amount: '120000.00', currency: 'PKR' },
        purposeCode: '0350',
      });
      expect.fail('Should require 428 CHALLENGE_REQUIRED');
    } catch (err: any) {
      expect(err.getStatus()).toBe(HttpStatus.PRECONDITION_REQUIRED);
      expect(err.getResponse().error).toBe('CHALLENGE_REQUIRED');
      expect(err.getResponse().meta.challengeId).toBeDefined();
    }
  });

  it('should execute transfer successfully, debit ledger, and return masked receipt (TC-TRF-01, TC-TRF-13)', async () => {
    const sourceBefore = db.getAccountById('acc-0193f-current');
    const balanceBefore = parseFloat(sourceBefore!.availableBalance);

    const idempotencyKey = 'idem-unique-test-key-1';
    const res = await controller.createTransfer(
      {
        fromAccountId: 'acc-0193f-current',
        rail: 'raast',
        beneficiaryId: 'ben-0193-fatima',
        amount: { amount: '15000.00', currency: 'PKR' },
        purposeCode: '0350',
        note: 'School fees',
      },
      idempotencyKey,
    );

    expect(res.id).toBeDefined();
    expect(res.status).toBe('completed');
    expect(res.networkRef).toContain('RRN602');
    expect(res.counterparty.title).toBe('FATIMA ZAHRA');

    // Verify double-entry ledger balance debit
    const sourceAfter = db.getAccountById('acc-0193f-current');
    expect(parseFloat(sourceAfter!.availableBalance)).toBe(balanceBefore - 15000.0);

    // Verify digital receipt retrieval (Screen 11 / DI-16)
    const receipt = controller.getReceipt(res.id);
    expect(receipt.paymentId).toBe(res.id);
    expect(receipt.status).toBe('completed');
    expect(receipt.from.maskedAccount).toContain('••••');
    expect(receipt.to.maskedAccount).toContain('••••');
    expect(receipt.networkRef).toBeDefined();
  });

  it('should replay saved response for identical idempotency key (TC-TRF-07, CLAUDE.md Rule 3)', async () => {
    const key = 'idem-replay-key-99';
    const payload = {
      fromAccountId: 'acc-0193f-current',
      rail: 'raast' as const,
      beneficiaryId: 'ben-0193-fatima',
      amount: { amount: '2000.00', currency: 'PKR' },
      purposeCode: '0350',
    };

    const first = await controller.createTransfer(payload, key);
    const second = await controller.createTransfer(payload, key);

    expect(first.id).toBe(second.id);
    expect(first.networkRef).toBe(second.networkRef);
  });

  it('should reject different payload with same idempotency key (TC-TRF-08)', async () => {
    const key = 'idem-conflict-key-88';
    await controller.createTransfer(
      {
        fromAccountId: 'acc-0193f-current',
        rail: 'raast',
        beneficiaryId: 'ben-0193-fatima',
        amount: { amount: '1000.00', currency: 'PKR' },
        purposeCode: '0350',
      },
      key,
    );

    // Different amount with same key
    await expect(
      controller.createTransfer(
        {
          fromAccountId: 'acc-0193f-current',
          rail: 'raast',
          beneficiaryId: 'ben-0193-fatima',
          amount: { amount: '9999.00', currency: 'PKR' },
          purposeCode: '0350',
        },
        key,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('should handle deterministic failure suffix .01 and pending suffix .02', async () => {
    const failRes = await controller.createTransfer({
      fromAccountId: 'acc-0193f-current',
      rail: 'raast',
      beneficiaryId: 'ben-0193-fatima',
      amount: { amount: '500.01', currency: 'PKR' },
      purposeCode: '0350',
    });
    expect(failRes.status).toBe('failed');
    expect(failRes.failureCode).toBe('RAIL_REJECTED');

    const pendingRes = await controller.createTransfer({
      fromAccountId: 'acc-0193f-current',
      rail: 'raast',
      beneficiaryId: 'ben-0193-fatima',
      amount: { amount: '500.02', currency: 'PKR' },
      purposeCode: '0350',
    });
    expect(pendingRes.status).toBe('pending');
    expect(pendingRes.statusNote).toBe('PENDING_CONFIRMATION');
  });
});
