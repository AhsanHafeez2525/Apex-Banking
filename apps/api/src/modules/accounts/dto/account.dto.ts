import { ApiProperty } from '@nestjs/swagger';

export class AccountBalanceAmountDto {
  @ApiProperty({ example: '1849250.00' })
  amount!: string;

  @ApiProperty({ example: 'PKR' })
  currency!: string;
}

export class AccountBalancesDto {
  @ApiProperty({ type: AccountBalanceAmountDto })
  available!: AccountBalanceAmountDto;

  @ApiProperty({ type: AccountBalanceAmountDto })
  ledger!: AccountBalanceAmountDto;

  @ApiProperty({ example: '2026-11-21T09:00:00Z' })
  asOf!: string;
}

export class AccountFlagsDto {
  @ApiProperty({ example: false })
  outgoingBlocked!: boolean;

  @ApiProperty({ example: null, nullable: true })
  coolingOffUntil!: string | null;
}

export class AccountItemDto {
  @ApiProperty({ example: 'acc-0193f-current' })
  id!: string;

  @ApiProperty({ example: 'CURRENT_PKR' })
  productCode!: string;

  @ApiProperty({ example: 'Current Account' })
  name!: string;

  @ApiProperty({ example: 'PK36 SCBL •• 6702' })
  maskedIban!: string;

  @ApiProperty({ example: 'PKR' })
  currency!: string;

  @ApiProperty({ example: 'active' })
  status!: string;

  @ApiProperty({ type: AccountBalancesDto })
  balances!: AccountBalancesDto;

  @ApiProperty({ type: AccountFlagsDto })
  flags!: AccountFlagsDto;
}

export class AccountsListResponseDto {
  @ApiProperty({ type: [AccountItemDto] })
  data!: AccountItemDto[];
}

export class AccountDetailsResponseDto {
  @ApiProperty({ example: 'acc-0193f-current' })
  id!: string;

  @ApiProperty({ example: 'PK36SCBL0000001123456702' })
  iban!: string;

  @ApiProperty({ example: '0000001123456702' })
  accountNumber!: string;

  @ApiProperty({ example: '03001234567' })
  raastId!: string;

  @ApiProperty({ example: 'Muhammad Hamza' })
  accountTitle!: string;

  @ApiProperty({ example: 'Main Branch, Lahore' })
  branch!: string;
}
