import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';
import { AccountsService } from './accounts.service.js';

describe('AccountsService (Testing & Security Specifications - 05)', () => {
  let db: InMemoryDbService;
  let service: AccountsService;

  beforeEach(() => {
    db = new InMemoryDbService();
    service = new AccountsService(db);
  });

  describe('Account Balance & IBAN Masking (TC-BE-ACC-01)', () => {
    it('lists deposit accounts with available vs ledger balance and masked IBAN', async () => {
      const res = await service.listAccounts();
      expect(res.data).toBeDefined();
      expect(res.data.length).toBeGreaterThan(0);

      const checking = res.data[0];
      expect(checking.id).toBeDefined();
      expect(checking.currency).toBe('PKR');
      expect(checking.maskedIban).toContain('••••');
      expect(checking.balances.available.amount).toBeDefined();
      expect(checking.balances.ledger.amount).toBeDefined();
    });

    it('returns full account details for authorized customer', async () => {
      const accounts = await service.listAccounts();
      const firstId = accounts.data[0].id;

      const details = await service.getAccountDetails(firstId);
      expect(details.id).toBe(firstId);
      expect(details.accountTitle).toBeDefined();
      expect(details.iban).toBeDefined();
    });

    it('lists transactions for an account', async () => {
      const accounts = await service.listAccounts();
      const firstId = accounts.data[0].id;

      const txns = await service.listTransactions(firstId);
      expect(txns.data).toBeDefined();
      expect(Array.isArray(txns.data)).toBe(true);
    });
  });
});
