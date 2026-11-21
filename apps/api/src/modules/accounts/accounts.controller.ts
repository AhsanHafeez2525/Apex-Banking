import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AccountsService } from './accounts.service.js';
import {
  AccountDetailsResponseDto,
  AccountsListResponseDto,
} from './dto/account.dto.js';
import {
  TransactionDetailResponseDto,
  TransactionsListResponseDto,
} from './dto/transaction.dto.js';

@ApiTags('5. Accounts, Balance & Transactions')
@Controller('v1')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get('accounts')
  @ApiOperation({
    summary: 'List accounts with available & ledger balance',
    description: 'Returns all active accounts with current available and ledger balances, currency, and masked IBAN.',
  })
  @ApiOkResponse({ type: AccountsListResponseDto })
  async listAccounts(): Promise<AccountsListResponseDto> {
    return this.accountsService.listAccounts();
  }

  @Get('accounts/:id/details')
  @ApiOperation({
    summary: 'Get decrypted full account details',
    description: 'Reveals full IBAN, account number, Raast ID, and account title for copy action.',
  })
  @ApiParam({ name: 'id', example: 'acc-0193f-current' })
  @ApiOkResponse({ type: AccountDetailsResponseDto })
  async getAccountDetails(@Param('id') id: string): Promise<AccountDetailsResponseDto> {
    return this.accountsService.getAccountDetails(id);
  }

  @Get('accounts/:id/transactions')
  @ApiOperation({
    summary: 'List cursor-paginated transaction history with filters',
    description: 'Retrieves transactions with status, category, rail, and counterparty metadata.',
  })
  @ApiParam({ name: 'id', example: 'acc-0193f-current' })
  @ApiQuery({ name: 'limit', required: false, example: 30 })
  @ApiQuery({ name: 'q', required: false, example: 'LESCO' })
  @ApiQuery({ name: 'type', required: false, example: 'all' })
  @ApiOkResponse({ type: TransactionsListResponseDto })
  async listTransactions(
    @Param('id') id: string,
    @Query('q') q?: string,
    @Query('type') type?: string,
    @Query('limit') limit?: number,
  ): Promise<TransactionsListResponseDto> {
    return this.accountsService.listTransactions(id, { q, type, limit: limit ? Number(limit) : 30 });
  }

  @Get('transactions/:id')
  @ApiOperation({
    summary: 'Get single transaction detail with timeline & network references',
    description: 'Returns status timeline, RRN, STAN, consumer number, and receipt availability.',
  })
  @ApiParam({ name: 'id', example: 'txn-0193-lesco' })
  @ApiOkResponse({ type: TransactionDetailResponseDto })
  async getTransactionDetail(@Param('id') id: string): Promise<TransactionDetailResponseDto> {
    return this.accountsService.getTransactionDetail(id);
  }
}
