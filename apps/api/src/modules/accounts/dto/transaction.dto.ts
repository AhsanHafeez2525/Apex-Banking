import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MoneyDto {
  @ApiProperty({ example: '18450.00' })
  amount!: string;

  @ApiProperty({ example: 'PKR' })
  currency!: string;
}

export class CounterpartyDto {
  @ApiProperty({ example: 'LESCO Electricity Bill' })
  name!: string;

  @ApiPropertyOptional({ example: '•••• 1182' })
  maskedAccount?: string;

  @ApiPropertyOptional({ example: '0928104819400' })
  consumerNumber?: string;

  @ApiPropertyOptional({ example: 'Systems Ltd' })
  bank?: string;
}

export class CategoryDto {
  @ApiProperty({ example: 'utilities' })
  key!: string;

  @ApiProperty({ example: 'Utilities' })
  label!: string;
}

export class TransactionItemDto {
  @ApiProperty({ example: 'txn-0193-lesco' })
  id!: string;

  @ApiProperty({ example: '2026-11-12T11:15:00Z' })
  occurredAt!: string;

  @ApiProperty({ example: 'debit', enum: ['credit', 'debit'] })
  direction!: 'credit' | 'debit';

  @ApiProperty({ type: MoneyDto })
  amount!: MoneyDto;

  @ApiProperty({ type: CounterpartyDto })
  counterparty!: CounterpartyDto;

  @ApiProperty({ example: '12 Nov 2026 · 1Bill Switch' })
  description!: string;

  @ApiProperty({ example: '1bill' })
  rail!: string;

  @ApiProperty({ example: 'bill' })
  type!: string;

  @ApiProperty({ type: CategoryDto })
  category!: CategoryDto;

  @ApiProperty({ example: 'completed' })
  status!: string;
}

export class TransactionsListResponseDto {
  @ApiProperty({ type: [TransactionItemDto] })
  data!: TransactionItemDto[];

  @ApiPropertyOptional({ example: 'eyJ...' })
  nextCursor?: string;
}

export class TransactionTimelineEntryDto {
  @ApiProperty({ example: 'initiated' })
  status!: string;

  @ApiProperty({ example: '2026-11-12T11:15:00Z' })
  at!: string;
}

export class TransactionReferencesDto {
  @ApiPropertyOptional({ example: '602614857302' })
  rrn?: string;

  @ApiPropertyOptional({ example: '849102' })
  stan?: string;

  @ApiPropertyOptional({ example: '1B-77881' })
  aggregatorRef?: string;
}

export class TransactionDetailResponseDto {
  @ApiProperty({ example: 'txn-0193-lesco' })
  id!: string;

  @ApiProperty({ example: 'acc-0193f-current' })
  accountId!: string;

  @ApiProperty({ example: 'bill' })
  type!: string;

  @ApiProperty({ example: 'debit' })
  direction!: 'credit' | 'debit';

  @ApiProperty({ type: MoneyDto })
  amount!: MoneyDto;

  @ApiProperty({ type: MoneyDto })
  fee!: MoneyDto;

  @ApiProperty({ type: CounterpartyDto })
  counterparty!: CounterpartyDto;

  @ApiProperty({ type: TransactionReferencesDto })
  references!: TransactionReferencesDto;

  @ApiProperty({ example: 'completed' })
  status!: string;

  @ApiProperty({ type: [TransactionTimelineEntryDto] })
  timeline!: TransactionTimelineEntryDto[];

  @ApiProperty({ type: CategoryDto })
  category!: CategoryDto;

  @ApiProperty({ example: true })
  receiptAvailable!: boolean;
}
