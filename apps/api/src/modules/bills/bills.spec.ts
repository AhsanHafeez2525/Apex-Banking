import { BadRequestException, ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';
import { BillsService } from './bills.service.js';

describe('BillsService (Module 09 / BIL-1 to BIL-4 / Screen 12)', () => {
  let inMemoryDb: InMemoryDbService;
  let service: BillsService;

  beforeEach(() => {
    inMemoryDb = new InMemoryDbService();
    service = new BillsService(inMemoryDb);
  });

  describe('Catalogue & Categories (BIL-1)', () => {
    it('should list all biller categories with Lucide icons', () => {
      const categories = service.getCategories();
      expect(categories.length).toBeGreaterThanOrEqual(8);
      const electricity = categories.find((c) => c.id === 'electricity');
      expect(electricity).toBeDefined();
      expect(electricity?.iconKey).toBe('zap');
    });

    it('should filter billers by category and search query', () => {
      const result = service.getBillers('electricity');
      expect(result.serviceStatus).toBe('nominal');
      expect(result.billers.some((b) => b.name === 'LESCO')).toBe(true);

      const searched = service.getBillers(undefined, 'LESCO');
      expect(searched.billers.length).toBe(1);
      expect(searched.billers[0].id).toBe('biller-lesco');
    });
  });

  describe('Bill Inquiry (BIL-2 / TC-BIL-01 / TC-BIL-02)', () => {
    it('should return inquiry details for valid consumer number (TC-BIL-01)', () => {
      const inquiry = service.inquireBill({
        billerId: 'biller-lesco',
        consumerNo: '09281048194',
      });

      expect(inquiry.inquiryRef).toBeDefined();
      expect(inquiry.consumerNo).toBe('09281048194');
      expect(inquiry.consumerNoMasked).toBe('0928••••194');
      expect(inquiry.customerName).toContain('HAMZA T');
      expect(inquiry.amountDue.amount).toBe('18450.00');
      expect(inquiry.amountAfterDue.amount).toBe('19370.00');
      expect(inquiry.dueDate).toBe('2026-11-25');
      expect(inquiry.status).toBe('unpaid');
    });

    it('should reject invalid consumer number format', () => {
      expect(() => {
        service.inquireBill({
          billerId: 'biller-lesco',
          consumerNo: '123', // Too short for LESCO (requires 11-15 digits)
        });
      }).toThrow(BadRequestException);
    });

    it('should return not found when consumer number ends with 404', () => {
      expect(() => {
        service.inquireBill({
          billerId: 'biller-lesco',
          consumerNo: '09281048404',
        });
      }).toThrow(NotFoundException);
    });

    it('should identify already-paid bills and block payment (TC-BIL-02)', () => {
      const inquiry = service.inquireBill({
        billerId: 'biller-lesco',
        consumerNo: '09281048000', // Mock rule: ends with 000 is paid
      });

      expect(inquiry.status).toBe('paid');

      expect(() => {
        service.payBill({
          inquiryRef: inquiry.inquiryRef,
          fromAccountId: 'acc-0193f-current',
          amount: inquiry.amountDue,
        });
      }).toThrow(UnprocessableEntityException);
    });
  });

  describe('Pay Bill & Ledger Updates (BIL-3 / TC-BIL-03 / TC-BIL-04)', () => {
    it('should successfully pay an unpaid bill, debit account, and return receipt (TC-BIL-03)', () => {
      const inquiry = service.inquireBill({
        billerId: 'biller-lesco',
        consumerNo: '09281048194',
      });

      const initialAccount = inMemoryDb.getAccountById('acc-0193f-current')!;
      const initialBal = parseFloat(initialAccount.availableBalance);

      const payment = service.payBill(
        {
          inquiryRef: inquiry.inquiryRef,
          fromAccountId: 'acc-0193f-current',
          amount: { amount: '18450.00', currency: 'PKR' },
        },
        'idem-bill-01',
      );

      expect(payment.status).toBe('completed');
      expect(payment.aggregatorRef).toContain('1BILL-');
      expect(payment.totalDebit.amount).toBe('18450.00');

      // Account debited
      const updatedAccount = inMemoryDb.getAccountById('acc-0193f-current')!;
      expect(parseFloat(updatedAccount.availableBalance)).toBeCloseTo(initialBal - 18450.0);

      // Inquiry cannot be reused
      expect(() => {
        service.payBill({
          inquiryRef: inquiry.inquiryRef,
          fromAccountId: 'acc-0193f-current',
          amount: { amount: '18450.00', currency: 'PKR' },
        });
      }).toThrow(ConflictException);

      // Receipt can be fetched
      const receipt = service.getReceipt(payment.paymentId);
      expect(receipt.status).toBe('completed');
      expect(receipt.billerName).toBe('LESCO');
      expect(receipt.aggregatorRef).toBe(payment.aggregatorRef);
    });

    it('should handle pending state for mock timeout consumer number ending with 999 (TC-BIL-04)', () => {
      const inquiry = service.inquireBill({
        billerId: 'biller-lesco',
        consumerNo: '09281048999',
      });

      const payment = service.payBill({
        inquiryRef: inquiry.inquiryRef,
        fromAccountId: 'acc-0193f-current',
        amount: inquiry.amountDue,
      });

      expect(payment.status).toBe('pending');
    });

    it('should reject payment if amount mismatches non-partial bill', () => {
      const inquiry = service.inquireBill({
        billerId: 'biller-lesco',
        consumerNo: '09281048194',
      });

      expect(() => {
        service.payBill({
          inquiryRef: inquiry.inquiryRef,
          fromAccountId: 'acc-0193f-current',
          amount: { amount: '1000.00', currency: 'PKR' }, // Mismatch
        });
      }).toThrow(UnprocessableEntityException);
    });

    it('should support idempotent replays with same key', () => {
      const inquiry = service.inquireBill({
        billerId: 'biller-lesco',
        consumerNo: '09281048194',
      });

      const key = 'idem-bill-replay-01';
      const p1 = service.payBill(
        {
          inquiryRef: inquiry.inquiryRef,
          fromAccountId: 'acc-0193f-current',
          amount: inquiry.amountDue,
        },
        key,
        'hash-123',
      );

      const p2 = service.payBill(
        {
          inquiryRef: inquiry.inquiryRef,
          fromAccountId: 'acc-0193f-current',
          amount: inquiry.amountDue,
        },
        key,
        'hash-123',
      );

      expect(p1.paymentId).toBe(p2.paymentId);
    });
  });

  describe('Mobile Top-up (BIL-3 / TC-BIL-05)', () => {
    it('should successfully execute a mobile top-up and debit limits (TC-BIL-05)', () => {
      const initialAccount = inMemoryDb.getAccountById('acc-0193f-current')!;
      const initialBal = parseFloat(initialAccount.availableBalance);

      const res = service.topup(
        {
          billerId: 'biller-jazz',
          msisdn: '03001234567',
          amount: { amount: '500.00', currency: 'PKR' },
          fromAccountId: 'acc-0193f-current',
        },
        'idem-topup-01',
      );

      expect(res.status).toBe('completed');
      expect(res.operator).toBe('Jazz');
      expect(res.amount.amount).toBe('500.00');

      const updatedAccount = inMemoryDb.getAccountById('acc-0193f-current')!;
      expect(parseFloat(updatedAccount.availableBalance)).toBeCloseTo(initialBal - 500.0);
    });

    it('should reject invalid mobile number or out-of-range amount', () => {
      expect(() => {
        service.topup({
          billerId: 'biller-jazz',
          msisdn: '01234567890', // Invalid prefix
          amount: { amount: '500.00', currency: 'PKR' },
          fromAccountId: 'acc-0193f-current',
        });
      }).toThrow(BadRequestException);

      expect(() => {
        service.topup({
          billerId: 'biller-jazz',
          msisdn: '03001234567',
          amount: { amount: '50.00', currency: 'PKR' }, // Below 100 min
          fromAccountId: 'acc-0193f-current',
        });
      }).toThrow(BadRequestException);
    });
  });

  describe('Saved Billers (BIL-4 / TC-BIL-06)', () => {
    it('should list pre-seeded saved billers', () => {
      const saved = service.getSavedBillers();
      expect(saved.length).toBeGreaterThanOrEqual(2);
      expect(saved.some((s) => s.nickname === 'LESCO Home' || s.nickname === 'Home Electricity')).toBe(true);
    });

    it('should save a new biller and block duplicates', () => {
      const newSaved = service.saveBiller({
        billerId: 'biller-kelectric',
        consumerNo: '1312345678901',
        nickname: 'Beach House Electricity',
      });

      expect(newSaved.id).toBeDefined();
      expect(newSaved.nickname).toBe('Beach House Electricity');

      // Duplicate attempt fails
      expect(() => {
        service.saveBiller({
          billerId: 'biller-kelectric',
          consumerNo: '1312345678901',
          nickname: 'Duplicate House',
        });
      }).toThrow(ConflictException);
    });

    it('should update and delete a saved biller', () => {
      const updated = service.updateSavedBiller('sb-lesco-home', {
        nickname: 'My Main Home LESCO',
      });
      expect(updated.nickname).toBe('My Main Home LESCO');

      const del = service.deleteSavedBiller('sb-lesco-home');
      expect(del.success).toBe(true);

      const listAfter = service.getSavedBillers();
      expect(listAfter.some((s) => s.id === 'sb-lesco-home')).toBe(false);
    });
  });
});
