import { Injectable, NotFoundException } from '@nestjs/common';
import { InMemoryDbService, StoredInsightCategory, StoredMonthlyRollup, StoredTransaction } from '../../common/data/in-memory-db.service.js';

@Injectable()
export class InsightsService {
  constructor(private readonly db: InMemoryDbService) {}

  getCategories(): StoredInsightCategory[] {
    return this.db.getInsightCategories();
  }

  getAvailableMonths(): { data: string[] } {
    return { data: this.db.getInsightMonths() };
  }

  getMonthlySummary(month?: string, customerId?: string): StoredMonthlyRollup {
    return this.db.getMonthlyInsight(month, customerId);
  }

  recategorise(
    transactionId: string,
    category: string,
    applyToMerchant: boolean = true,
  ): { id: string; category: string; source: string; txn: StoredTransaction } {
    try {
      const txn = this.db.recategoriseTransaction(transactionId, category, applyToMerchant);
      return {
        id: txn.id,
        category: txn.categoryKey,
        source: 'user',
        txn,
      };
    } catch (err: any) {
      throw new NotFoundException(err.message || 'Transaction not found');
    }
  }
}
