import { describe, it, expect, beforeEach } from 'vitest';
import { SupportService } from './support.service.js';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';

describe('SupportService', () => {
  let service: SupportService;
  let db: InMemoryDbService;

  beforeEach(() => {
    db = new InMemoryDbService();
    service = new SupportService(db);
  });

  it('should return FAQ categories and searchable FAQs (SUP-1)', () => {
    const categories = service.getFaqCategories();
    expect(categories.length).toBeGreaterThan(0);

    const faqs = service.getFaqs(undefined, 'PIN');
    expect(faqs.length).toBeGreaterThan(0);
    expect(faqs[0].question).toContain('PIN');
  });

  it('should create complaint and return ticket number with SLA due date (TC-SUP-01)', () => {
    const complaint = service.createComplaint('cust-hamza-01', {
      categoryId: 'comp-cat-transfer',
      subject: 'Raast transfer did not credit',
      description: 'Transfer of Rs 25,000 to Allied Bank was not credited.',
    });

    expect(complaint.ticketNo).toMatch(/^CMP-2026-\d{6}$/);
    expect(complaint.status).toBe('submitted');
    expect(complaint.slaDueAt).toBeDefined();
    expect(complaint.events.length).toBe(1);
  });

  it('should return branches and ATMs sorted by distance (SUP-3, TC-SUP-02)', () => {
    const locations = service.getBranches(31.5102, 74.3441, 10, 'all');
    expect(locations.length).toBeGreaterThan(0);
    expect(locations[0].distanceKm).toBeDefined();
    expect(parseFloat(locations[0].distanceKm!)).toBeLessThanOrEqual(parseFloat(locations[1].distanceKm!));
  });

  it('should work without location permission via city filter (SUP-3)', () => {
    const cities = service.getCities();
    expect(cities).toContain('Lahore');

    const lahoreBranches = service.getBranches(undefined, undefined, undefined, 'all', 'Lahore');
    expect(lahoreBranches.length).toBeGreaterThan(0);
    expect(lahoreBranches.every((b) => b.city.toLowerCase() === 'lahore')).toBe(true);
  });
});
