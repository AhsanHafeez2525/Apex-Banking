import { describe, it, expect, beforeEach } from 'vitest';
import { AdminService } from './admin.service.js';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';

describe('AdminService', () => {
  let service: AdminService;
  let db: InMemoryDbService;

  beforeEach(() => {
    db = new InMemoryDbService();
    service = new AdminService(db);
  });

  it('should return current staff session (ADM-1)', () => {
    const me = service.getMe();
    expect(me.displayName).toBe('Ahmed Khan');
    expect(me.roles).toContain('operations');
  });

  it('should search customers with masked PII by default (ADM-2)', () => {
    const results = service.searchCustomers('Hamza');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].cnicMasked).toContain('•••••••');
    expect(results[0].phoneMasked).toContain('•••');
  });

  it('should reveal PII with audit reason (ADM-2, TC-ADM-02)', () => {
    const res = service.revealPii('cust-hamza-01', {
      field: 'cnic',
      reason: 'Verified customer over phone call for transaction dispute',
    });
    expect(res.value).toMatch(/\d{5}-\d{7}-\d/);
    expect(res.expiresInSeconds).toBe(60);

    const logs = service.getAuditLogs(undefined, 'pii.revealed');
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].action).toBe('pii.revealed');
  });

  it('should enforce maker-checker rule: maker cannot approve own request (ADM-3, TC-ADM-03)', () => {
    const approval = service.createApproval({
      actionType: 'limit.change',
      targetType: 'customer',
      targetId: 'cust-hamza-01',
      payload: { newLimit: '2000000.00' },
      reason: 'Business customer limit upgrade request',
    });

    // Attempt self-approval by maker staff-01
    expect(() =>
      service.decideApproval(approval.id, { decision: 'approved' }, 'staff-01')
    ).toThrowError(/Self-approval not allowed/);

    // Checker staff-02 approves successfully
    const decided = service.decideApproval(approval.id, { decision: 'approved', note: 'KYC verified' }, 'staff-02');
    expect(decided.status).toBe('approved');
    expect(decided.checkerId).toBe('staff-02');
  });

  it('should return monitoring alerts and allow status update (ADM-5, TC-ADM-05)', () => {
    const alerts = service.getAlerts();
    expect(alerts.length).toBeGreaterThan(0);

    const updated = service.updateAlert(alerts[0].id, {
      status: 'assigned',
      assigneeId: 'staff-01',
    });
    expect(updated.status).toBe('assigned');
  });
});
