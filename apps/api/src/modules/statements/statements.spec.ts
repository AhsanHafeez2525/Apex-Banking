import { Test, TestingModule } from '@nestjs/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { StatementsService } from './statements.service.js';
import { StatementsController } from './statements.controller.js';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';
import { UnprocessableEntityException, NotFoundException } from '@nestjs/common';

describe('StatementsModule (Backend 06)', () => {
  let service: StatementsService;
  let controller: StatementsController;
  let db: InMemoryDbService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StatementsController],
      providers: [StatementsService, InMemoryDbService],
    }).compile();

    service = module.get<StatementsService>(StatementsService);
    controller = module.get<StatementsController>(StatementsController);
    db = module.get<InMemoryDbService>(InMemoryDbService);
  });

  it('should list past 24 months with availability status', async () => {
    const res = await controller.listStatements('acc-0193f-current');
    expect(res.data).toBeDefined();
    expect(res.data.length).toBe(24);

    // October 2026 was pre-seeded
    const oct = res.data.find((m) => m.month === '2026-10');
    expect(oct).toBeDefined();
    expect(oct?.status).toBe('ready');
  });

  it('should enqueue a statement generation for an eligible past month', async () => {
    const res = await controller.requestStatement('acc-0193f-current', { month: '2026-08' });
    expect(res.status).toBe('queued');
    expect(res.statementId).toBeDefined();
    expect(res.period.from).toBe('2026-08-01');
    expect(res.period.to).toBe('2026-08-31');
  });

  it('should return existing ready statement if already generated', async () => {
    const res = await controller.requestStatement('acc-0193f-current', { month: '2026-10' });
    expect(res.status).toBe('ready');
    expect(res.statementId).toBe('stmt-0193f-2026-10');
  });

  it('should reject future month with PERIOD_OUT_OF_RANGE', async () => {
    await expect(
      controller.requestStatement('acc-0193f-current', { month: '2028-01' }),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('should throw 404 for unknown account', async () => {
    await expect(
      controller.listStatements('non-existent-account'),
    ).rejects.toThrow(NotFoundException);
  });

  it('should return fresh 5-minute pre-signed download URL for ready statement', async () => {
    const detail = await controller.getStatementDetail('stmt-0193f-2026-10');
    expect(detail.status).toBe('ready');
    expect(detail.download).toBeDefined();
    expect(detail.download?.expiresIn).toBe(300);
    expect(detail.download?.url).toContain('X-Amz-Expires=300');
  });
});
