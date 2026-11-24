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
import { BeneficiariesService } from './beneficiaries.service.js';
import { BeneficiariesController } from './beneficiaries.controller.js';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';

describe('BeneficiariesModule (Backend 07 & TRF-7)', () => {
  let service: BeneficiariesService;
  let controller: BeneficiariesController;
  let db: InMemoryDbService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BeneficiariesController],
      providers: [BeneficiariesService, InMemoryDbService],
    }).compile();

    service = module.get<BeneficiariesService>(BeneficiariesService);
    controller = module.get<BeneficiariesController>(BeneficiariesController);
    db = module.get<InMemoryDbService>(InMemoryDbService);
  });

  it('should list clearing banks directory', () => {
    const res = controller.getBanks();
    expect(res.data).toBeDefined();
    expect(res.data.length).toBeGreaterThan(0);
    const hbl = res.data.find((b) => b.code === 'HBL');
    expect(hbl).toBeDefined();
    expect(hbl?.rails).toContain('raast');
  });

  it('should fetch verified account title for Raast payee', async () => {
    const res = await controller.titleFetch({
      rail: 'raast',
      accountOrRaastId: '03009876543',
    });

    expect(res.title).toBe('MUHAMMAD USMAN KHAN');
    expect(res.maskedAccount).toBe('0300 •••• 543');
    expect(res.titleToken).toBeDefined();
    expect(res.expiresAt).toBeDefined();
    expect(res.bank.code).toBe('HBL');
  });

  it('should detect name match and mismatch warning (TC-TRF-12)', async () => {
    // Exact/Partial match
    const matchRes = await controller.titleFetch({
      rail: 'raast',
      accountOrRaastId: '03009876543',
      expectedName: 'Usman Khan',
    });
    expect(matchRes.nameMatch).toBe('match');

    // Mismatch
    const mismatchRes = await controller.titleFetch({
      rail: 'raast',
      accountOrRaastId: '03009876543',
      expectedName: 'Tariq Mehmood',
    });
    expect(mismatchRes.nameMatch).toBe('mismatch');
  });

  it('should reject title fetch for customer own account (OWN_ACCOUNT)', async () => {
    await expect(
      controller.titleFetch({
        rail: 'intra',
        accountOrRaastId: '0000001123456702',
      }),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('should list pre-seeded beneficiaries with cooling-off badges (DI-14, DI-26)', () => {
    const res = controller.listBeneficiaries();
    expect(res.data).toBeDefined();
    expect(res.data.length).toBeGreaterThan(0);

    const usman = res.data.find((b) => b.title === 'MUHAMMAD USMAN KHAN');
    expect(usman).toBeDefined();
    expect(usman?.status).toBe('cooling');
    expect(usman?.coolingLimit?.amount).toBe('25000.00');
  });

  it('should require OTP step-up challenge when adding a new beneficiary (428 CHALLENGE_REQUIRED)', async () => {
    const tf = await controller.titleFetch({
      rail: 'raast',
      accountOrRaastId: '03129999999',
    });

    try {
      await controller.createBeneficiary({
        titleToken: tf.titleToken,
        nickname: 'Bilal Bhai',
      });
      expect.fail('Should have thrown 428 CHALLENGE_REQUIRED');
    } catch (err: any) {
      expect(err.getStatus()).toBe(HttpStatus.PRECONDITION_REQUIRED);
      expect(err.getResponse().error).toBe('CHALLENGE_REQUIRED');
      expect(err.getResponse().meta.challengeId).toBeDefined();
    }
  });

  it('should successfully add new beneficiary after verifying OTP challenge', async () => {
    const tf = await controller.titleFetch({
      rail: 'raast',
      accountOrRaastId: '03129999999',
    });

    // 1. Trigger challenge
    let challengeId = '';
    try {
      await controller.createBeneficiary({
        titleToken: tf.titleToken,
        nickname: 'Bilal Office',
      });
    } catch (err: any) {
      challengeId = err.getResponse().meta.challengeId;
    }

    expect(challengeId).toBeDefined();

    // 2. Verify OTP
    const verifyRes = controller.verifyChallenge(challengeId, { code: '123456' });
    expect(verifyRes.status).toBe('approved');

    // 3. Retry create with X-Challenge-Id
    const created = await controller.createBeneficiary(
      {
        titleToken: tf.titleToken,
        nickname: 'Bilal Office',
      },
      challengeId,
    );

    expect(created.id).toBeDefined();
    expect(created.nickname).toBe('Bilal Office');
    expect(created.status).toBe('cooling');
  });

  it('should update beneficiary nickname and soft delete', () => {
    const list = controller.listBeneficiaries().data;
    const first = list[0];

    const updated = controller.updateNickname(first.id, { nickname: 'Renamed Nickname' });
    expect(updated.nickname).toBe('Renamed Nickname');

    controller.deleteBeneficiary(first.id);

    expect(() => controller.getBeneficiary(first.id)).toThrow(NotFoundException);
  });
});
