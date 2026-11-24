import { describe, it, expect, beforeEach } from 'vitest';
import { CardsService } from './cards.service.js';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';
import { NotFoundException, ConflictException, UnprocessableEntityException } from '@nestjs/common';

describe('CardsService (Module 10 - Debit Cards)', () => {
  let service: CardsService;
  let db: InMemoryDbService;

  beforeEach(() => {
    db = new InMemoryDbService();
    service = new CardsService(db);
  });

  describe('UC-1: View Cards (CRD-1, TC-CRD-03)', () => {
    it('should list cards with masked PAN and no CVV', () => {
      const cards = service.getCards('cust-hamza-01');
      expect(cards.length).toBeGreaterThan(0);

      const card = cards[0];
      expect(card.last4).toBe('4829');
      expect(card.expiryMonth).toBe(9);
      expect(card.expiryYear).toBe(2029);
      expect(card.network).toBe('1LINK');
      expect(card.product).toBe('debit_titanium');
      expect(card.embossedName).toBe('HAMZA TARIQ');
      expect(card.status).toBe('active');

      // CRD-1 / TC-CRD-03 Security check: never return full PAN or CVV
      expect((card as any).pan).toBeUndefined();
      expect((card as any).cvv).toBeUndefined();
    });

    it('should get card by ID', () => {
      const card = service.getCardById('card-0193f-titanium');
      expect(card).toBeDefined();
      expect(card.id).toBe('card-0193f-titanium');
    });

    it('should throw NotFoundException for unknown card', () => {
      expect(() => service.getCardById('unknown-card')).toThrow(NotFoundException);
    });
  });

  describe('UC-2 & UC-3: Freeze and Unfreeze (CRD-2, TC-CRD-01, TC-CRD-02)', () => {
    it('should freeze an active card', () => {
      const res = service.freezeCard('card-0193f-titanium');
      expect(res.status).toBe('frozen');
      expect(res.card.status).toBe('frozen');

      const updated = service.getCardById('card-0193f-titanium');
      expect(updated.status).toBe('frozen');
    });

    it('should unfreeze a frozen card', () => {
      service.freezeCard('card-0193f-titanium');
      const res = service.unfreezeCard('card-0193f-titanium');
      expect(res.status).toBe('active');
      expect(res.card.status).toBe('active');

      const updated = service.getCardById('card-0193f-titanium');
      expect(updated.status).toBe('active');
    });
  });

  describe('UC-4 & UC-5: Update Card Controls & Spending Limits (CRD-4, TC-CRD-04, DI-18)', () => {
    it('should update ecommerce and international toggles and valid limits', () => {
      const updated = service.updateControls('card-0193f-titanium', {
        ecommerce: false,
        international: true,
        atmLimit: { amount: '50000.00' },
        posLimit: { amount: '200000.00' },
        ecommerceLimit: { amount: '100000.00' },
      });

      expect(updated.controls.ecommerce).toBe(false);
      expect(updated.controls.international).toBe(true);
      expect(updated.controls.limits.atm.amount.amount).toBe('50000.00');
      expect(updated.controls.limits.pos.amount.amount).toBe('200000.00');
      expect(updated.controls.limits.ecommerce.amount.amount).toBe('100000.00');
    });

    it('should reject ATM limit exceeding bank maximum (TC-CRD-04)', () => {
      expect(() =>
        service.updateControls('card-0193f-titanium', {
          atmLimit: { amount: '250000.00' }, // Max is 200,000.00
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('should reject POS limit exceeding bank maximum', () => {
      expect(() =>
        service.updateControls('card-0193f-titanium', {
          posLimit: { amount: '600000.00' }, // Max is 500,000.00
        }),
      ).toThrow(UnprocessableEntityException);
    });
  });

  describe('UC-6: PIN Session (CRD-3)', () => {
    it('should create a secure processor PIN session', () => {
      const session = service.createPinSession('card-0193f-titanium');
      expect(session.cardId).toBe('card-0193f-titanium');
      expect(session.sessionUrl).toContain('https://');
      expect(session.sessionToken).toBeDefined();
      expect(new Date(session.expiresAt).getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe('UC-7: Report Lost or Stolen (CRD-5, TC-CRD-05)', () => {
    it('should permanently block the card and generate replacement request', () => {
      const res = service.reportLost('card-0193f-titanium', { reason: 'lost' });
      expect(res.card.status).toBe('blocked_lost');
      expect(res.replacement).toBeDefined();
      expect(res.replacement.reference).toContain('REQ-CRD-');
      expect(res.replacement.status).toBe('requested');
      expect(res.replacement.etaDays).toBe(5);

      // Verify card cannot be frozen, unfrozen, or edited once blocked
      expect(() => service.freezeCard('card-0193f-titanium')).toThrow(ConflictException);
      expect(() => service.unfreezeCard('card-0193f-titanium')).toThrow(ConflictException);
      expect(() =>
        service.updateControls('card-0193f-titanium', { ecommerce: true }),
      ).toThrow(ConflictException);
      expect(() => service.createPinSession('card-0193f-titanium')).toThrow(ConflictException);
    });
  });
});
