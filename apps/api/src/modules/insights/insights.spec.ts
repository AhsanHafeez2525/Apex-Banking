import { describe, it, expect, beforeEach } from 'vitest';
import { InsightsService } from './insights.service.js';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';

describe('InsightsService', () => {
  let service: InsightsService;
  let db: InMemoryDbService;

  beforeEach(() => {
    db = new InMemoryDbService();
    service = new InsightsService(db);
  });

  it('should return available categories with keys and colors', () => {
    const categories = service.getCategories();
    expect(categories.length).toBeGreaterThan(0);
    const groceries = categories.find((c) => c.key === 'groceries');
    expect(groceries).toBeDefined();
    expect(groceries?.color).toBe('#F59E0B');
  });

  it('should return available months sorted descending', () => {
    const months = service.getAvailableMonths();
    expect(months.data).toContain('2026-11');
    expect(months.data[0]).toBe('2026-11');
  });

  it('should return monthly summary matching Screen 39 spec (TC-INS-03)', () => {
    const summary = service.getMonthlySummary('2026-11');
    expect(summary.month).toBe('2026-11');
    expect(summary.totalSpent.amount).toBe('248500.00');
    expect(summary.totalIn.amount).toBe('420000.00');
    expect(summary.net.amount).toBe('171500.00');
    expect(summary.changePct).toBe('-12.4');
    expect(summary.categories.length).toBe(5);
  });

  it('should re-categorise transaction and remember merchant override (TC-INS-02)', () => {
    const res = service.recategorise('txn-0193-alfatah', 'transport', true);
    expect(res.category).toBe('transport');
    expect(res.source).toBe('user');
    expect(res.txn.categoryKey).toBe('transport');
  });
});
