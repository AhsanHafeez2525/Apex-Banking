import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, Matches } from 'class-validator';

export class RequestStatementDto {
  @ApiProperty({
    example: '2026-10',
    description: 'Year and month (YYYY-MM) within the last 24 months',
  })
  @IsNotEmpty()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'month must be in YYYY-MM format (e.g. 2026-10)',
  })
  month!: string;
}

export class StatementPeriodDto {
  @ApiProperty({ example: '2026-10-01' })
  from!: string;

  @ApiProperty({ example: '2026-10-31' })
  to!: string;
}

export class RequestStatementResponseDto {
  @ApiProperty({ example: '0193f-stmt-2026-10' })
  statementId!: string;

  @ApiProperty({ example: 'queued', enum: ['queued', 'generating', 'ready', 'failed', 'expired'] })
  status!: string;

  @ApiProperty({ type: StatementPeriodDto })
  period!: StatementPeriodDto;

  @ApiPropertyOptional({ example: 'Statement requested and queued for generation.' })
  message?: string;
}

export class StatementItemDto {
  @ApiProperty({ example: '0193f-stmt-2026-10' })
  id!: string;

  @ApiProperty({ example: 'acc-0193f-current' })
  accountId!: string;

  @ApiProperty({ example: '2026-10' })
  month!: string;

  @ApiProperty({ example: 'ready', enum: ['available', 'queued', 'generating', 'ready', 'failed', 'expired'] })
  status!: string;

  @ApiProperty({ example: '1849250.00' })
  openingBalance!: string;

  @ApiProperty({ example: '1899250.00' })
  closingBalance!: string;

  @ApiProperty({ example: '350000.00' })
  totalCredits!: string;

  @ApiProperty({ example: '18450.00' })
  totalDebits!: string;

  @ApiProperty({ example: 'PKR' })
  currency!: string;

  @ApiPropertyOptional({ example: '2026-11-17T10:16:02Z' })
  generatedAt?: string;

  @ApiPropertyOptional({ example: 184233 })
  sizeBytes?: number;
}

export class StatementsListResponseDto {
  @ApiProperty({ type: [StatementItemDto] })
  data!: StatementItemDto[];
}

export class StatementDownloadDto {
  @ApiProperty({ example: 'https://s3.ap-southeast-1.amazonaws.com/statements/statement-2026-10.pdf' })
  url!: string;

  @ApiProperty({ example: 300, description: 'Expiry duration in seconds (5 min)' })
  expiresIn!: number;

  @ApiProperty({ example: 'application/pdf' })
  contentType!: string;

  @ApiProperty({ example: 184233 })
  sizeBytes!: number;
}

export class StatementDetailResponseDto {
  @ApiProperty({ example: '0193f-stmt-2026-10' })
  statementId!: string;

  @ApiProperty({ example: 'acc-0193f-current' })
  accountId!: string;

  @ApiProperty({ example: '2026-10' })
  month!: string;

  @ApiProperty({ example: 'ready', enum: ['queued', 'generating', 'ready', 'failed', 'expired'] })
  status!: string;

  @ApiPropertyOptional({ type: StatementDownloadDto })
  download?: StatementDownloadDto;

  @ApiPropertyOptional({ example: '2026-11-17T10:16:02Z' })
  generatedAt?: string;
}
