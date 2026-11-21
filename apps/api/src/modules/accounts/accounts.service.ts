import { Injectable, NotFoundException } from '@nestjs/common';
import { InMemoryDbService, StoredAccount, StoredTransaction } from '../../common/data/in-memory-db.service.js';
import {
  AccountDetailsResponseDto,
  AccountItemDto,
  AccountsListResponseDto,
} from './dto/account.dto.js';
import {
  TransactionDetailResponseDto,
  TransactionItemDto,
  TransactionsListResponseDto,
} from './dto/transaction.dto.js';

@Injectable()
export class AccountsService {
  constructor(private readonly db: InMemoryDbService) {}

  async listAccounts(): Promise<AccountsListResponseDto> {
    const rawAccounts = this.db.getAllAccounts();
    const data: AccountItemDto[] = rawAccounts.map((acc) => ({
      id: acc.id,
      productCode: acc.productCode,
      name: acc.name,
      maskedIban: acc.maskedIban,
      currency: acc.currency,
      status: acc.status,
      balances: {
        available: { amount: acc.availableBalance, currency: acc.currency },
        ledger: { amount: acc.ledgerBalance, currency: acc.currency },
        asOf: acc.asOf,
      },
      flags: {
        outgoingBlocked: acc.outgoingBlocked,
        coolingOffUntil: acc.coolingOffUntil || null,
      },
    }));

    return { data };
  }

  async getAccountDetails(accountId: string): Promise<AccountDetailsResponseDto> {
    const acc = this.db.getAccountById(accountId);
    if (!acc) {
      throw new NotFoundException(`Account '${accountId}' not found.`);
    }

    return {
      id: acc.id,
      iban: acc.fullIban,
      accountNumber: acc.accountNumber,
      raastId: '03001234567',
      accountTitle: 'Muhammad Hamza',
      branch: 'Main Branch, SCBL Mall Road, Lahore',
    };
  }

  async listTransactions(
    accountId: string,
    filters?: { q?: string; type?: string; limit?: number },
  ): Promise<TransactionsListResponseDto> {
    const rawTxns = this.db.getTransactions(accountId, filters);
    const data: TransactionItemDto[] = rawTxns.map((t) => ({
      id: t.id,
      occurredAt: t.occurredAt,
      direction: t.direction,
      amount: { amount: t.amount, currency: t.currency },
      counterparty: {
        name: t.counterpartyName,
        maskedAccount: t.counterpartyMasked,
        consumerNumber: t.consumerNumber,
        bank: t.bank,
      },
      description: t.description,
      rail: t.rail,
      type: t.type,
      category: { key: t.categoryKey, label: t.categoryLabel },
      status: t.status,
    }));

    return { data };
  }

  async getTransactionDetail(id: string): Promise<TransactionDetailResponseDto> {
    const t = this.db.getTransactionById(id);
    if (!t) {
      throw new NotFoundException(`Transaction '${id}' not found.`);
    }

    return {
      id: t.id,
      accountId: t.accountId,
      type: t.type,
      direction: t.direction,
      amount: { amount: t.amount, currency: t.currency },
      fee: { amount: '0.00', currency: t.currency },
      counterparty: {
        name: t.counterpartyName,
        consumerNumber: t.consumerNumber,
        maskedAccount: t.counterpartyMasked,
        bank: t.bank,
      },
      references: {
        rrn: t.rrn || '602614857302',
        stan: t.stan || '849102',
        aggregatorRef: t.rail === '1bill' ? '1B-77881' : undefined,
      },
      status: t.status,
      timeline: [
        { status: 'initiated', at: t.occurredAt },
        { status: 'completed', at: t.postedAt },
      ],
      category: { key: t.categoryKey, label: t.categoryLabel },
      receiptAvailable: t.receiptAvailable,
    };
  }
}
