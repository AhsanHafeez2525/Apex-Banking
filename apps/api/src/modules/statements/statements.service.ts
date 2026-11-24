import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  InMemoryDbService,
  StoredStatement,
} from '../../common/data/in-memory-db.service.js';
import {
  RequestStatementDto,
  RequestStatementResponseDto,
  StatementDetailResponseDto,
  StatementItemDto,
  StatementsListResponseDto,
} from './dto/statement.dto.js';

@Injectable()
export class StatementsService {
  constructor(private readonly db: InMemoryDbService) {
    this.seedPastStatements();
  }

  private seedPastStatements() {
    // Seed standard ready statement for testing
    const defaultAccountId = 'acc-0193f-current';
    const defaultCustomerId = 'cust-hamza-01';

    const sampleStatement: StoredStatement = {
      id: 'stmt-0193f-2026-10',
      accountId: defaultAccountId,
      customerId: defaultCustomerId,
      month: '2026-10',
      periodStart: '2026-10-01',
      periodEnd: '2026-10-31',
      isPartial: false,
      status: 'ready',
      attempts: 1,
      s3Key: `statements/${defaultAccountId}/2026-10/stmt-0193f-2026-10.pdf`,
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      sizeBytes: 184233,
      openingBalance: '1549250.00',
      closingBalance: '1899250.00',
      totalCredits: '350000.00',
      totalDebits: '0.00',
      currency: 'PKR',
      generatedAt: '2026-11-01T04:00:00Z',
      createdAt: '2026-11-01T03:55:00Z',
      downloadUrl: `https://statements.apexbanking.pk/download/statements/${defaultAccountId}/2026-10/stmt-0193f-2026-10.pdf?expires=300`,
      downloadUrlExpiresAt: new Date(Date.now() + 300 * 1000).toISOString(),
    };

    this.db.saveStatement(sampleStatement);
  }

  /**
   * Request / Enqueue an asynchronous statement generation
   */
  async requestStatement(
    accountId: string,
    dto: RequestStatementDto,
  ): Promise<RequestStatementResponseDto> {
    const account = this.db.getAccountById(accountId);
    if (!account) {
      throw new NotFoundException(`Account '${accountId}' not found.`);
    }

    const { month } = dto;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-12

    const [yearStr, monthStr] = month.split('-');
    const reqYear = parseInt(yearStr, 10);
    const reqMonth = parseInt(monthStr, 10);

    // Compute month difference
    const diffMonths = (currentYear - reqYear) * 12 + (currentMonth - reqMonth);

    // Within last 24 months, cannot be future month
    if (diffMonths < 0 || diffMonths > 24) {
      throw new UnprocessableEntityException({
        code: 'PERIOD_OUT_OF_RANGE',
        message: 'Statement month must be within the last 24 months and not in the future.',
      });
    }

    // Check for existing statement
    const existing = this.db.findStatementByMonth(accountId, month);
    if (existing && existing.status === 'ready') {
      return {
        statementId: existing.id,
        status: existing.status,
        period: {
          from: existing.periodStart,
          to: existing.periodEnd,
        },
        message: 'Statement already generated and available.',
      };
    }

    // Calculate dates
    const startDate = new Date(Date.UTC(reqYear, reqMonth - 1, 1));
    const lastDay = new Date(Date.UTC(reqYear, reqMonth, 0)).getDate();
    const endDate = new Date(Date.UTC(reqYear, reqMonth - 1, lastDay));

    const periodStart = startDate.toISOString().split('T')[0];
    const periodEnd = endDate.toISOString().split('T')[0];
    const statementId = `stmt-${Date.now()}-${month}`;

    const newStatement: StoredStatement = {
      id: statementId,
      accountId,
      customerId: account.customerId,
      month,
      periodStart,
      periodEnd,
      isPartial: diffMonths === 0,
      status: 'queued',
      attempts: 0,
      openingBalance: account.ledgerBalance,
      closingBalance: account.availableBalance,
      totalCredits: '0.00',
      totalDebits: '0.00',
      currency: account.currency,
      createdAt: new Date().toISOString(),
    };

    this.db.saveStatement(newStatement);

    // Simulate async background BullMQ processing (moves from queued -> generating -> ready in 1.5s)
    setTimeout(() => {
      newStatement.status = 'generating';
      newStatement.attempts += 1;
      this.db.saveStatement(newStatement);

      setTimeout(() => {
        newStatement.status = 'ready';
        newStatement.generatedAt = new Date().toISOString();
        newStatement.sizeBytes = 184233;
        newStatement.s3Key = `statements/${accountId}/${month}/${statementId}.pdf`;
        newStatement.sha256 = '4a5e1e55092f0385bf516089b33a595304aa3d56f5a34e06bc8ecb8fa4868f71';
        newStatement.downloadUrl = `https://statements.apexbanking.pk/download/statements/${accountId}/${month}/${statementId}.pdf?expires=300`;
        newStatement.downloadUrlExpiresAt = new Date(Date.now() + 300 * 1000).toISOString();
        this.db.saveStatement(newStatement);
      }, 1000);
    }, 500);

    return {
      statementId,
      status: 'queued',
      period: {
        from: periodStart,
        to: periodEnd,
      },
      message: 'Statement generation queued successfully.',
    };
  }

  /**
   * List 24 available and generated months
   */
  async listStatements(accountId: string): Promise<StatementsListResponseDto> {
    const account = this.db.getAccountById(accountId);
    if (!account) {
      throw new NotFoundException(`Account '${accountId}' not found.`);
    }

    const storedStatements = this.db.getAllStatements(accountId);
    const statementMap = new Map(storedStatements.map((s) => [s.month, s]));

    const now = new Date();
    const monthsList: StatementItemDto[] = [];

    // Generate list of the past 24 complete months
    for (let i = 1; i <= 24; i++) {
      const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() - i, 1));
      const year = d.getUTCFullYear();
      const monthNum = String(d.getUTCMonth() + 1).padStart(2, '0');
      const monthKey = `${year}-${monthNum}`;

      const existing = statementMap.get(monthKey);
      if (existing) {
        monthsList.push({
          id: existing.id,
          accountId: existing.accountId,
          month: existing.month,
          status: existing.status,
          openingBalance: existing.openingBalance,
          closingBalance: existing.closingBalance,
          totalCredits: existing.totalCredits,
          totalDebits: existing.totalDebits,
          currency: existing.currency,
          generatedAt: existing.generatedAt,
          sizeBytes: existing.sizeBytes,
        });
      } else {
        monthsList.push({
          id: `avail-${monthKey}`,
          accountId,
          month: monthKey,
          status: 'available',
          openingBalance: '0.00',
          closingBalance: '0.00',
          totalCredits: '0.00',
          totalDebits: '0.00',
          currency: account.currency,
        });
      }
    }

    return { data: monthsList };
  }

  /**
   * Get single statement details and fresh 5-minute pre-signed download URL
   */
  async getStatementDetail(statementId: string): Promise<StatementDetailResponseDto> {
    const stmt = this.db.getStatementById(statementId);
    if (!stmt) {
      throw new NotFoundException(`Statement '${statementId}' not found.`);
    }

    let downloadInfo = undefined;
    if (stmt.status === 'ready') {
      // Refresh signed URL with 300s (5 minutes) expiry
      const freshSignedUrl = `https://statements.apexbanking.pk/download/${stmt.s3Key}?X-Amz-Expires=300&t=${Date.now()}`;
      stmt.downloadUrl = freshSignedUrl;
      stmt.downloadUrlExpiresAt = new Date(Date.now() + 300 * 1000).toISOString();
      this.db.saveStatement(stmt);

      downloadInfo = {
        url: freshSignedUrl,
        expiresIn: 300,
        contentType: 'application/pdf',
        sizeBytes: stmt.sizeBytes || 184233,
      };
    }

    return {
      statementId: stmt.id,
      accountId: stmt.accountId,
      month: stmt.month,
      status: stmt.status,
      download: downloadInfo,
      generatedAt: stmt.generatedAt,
    };
  }
}
