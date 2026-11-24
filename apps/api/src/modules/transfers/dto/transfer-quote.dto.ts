import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class AmountDto {
  @ApiProperty({ example: '50000.00' })
  @IsString()
  @Matches(/^\d{1,13}(\.\d{1,2})?$/, {
    message: 'Amount must be a valid positive decimal string with up to 2 decimal places',
  })
  amount: string;

  @ApiProperty({ example: 'PKR', default: 'PKR' })
  @IsString()
  @IsIn(['PKR'])
  currency: string;
}

export class TransferQuoteRequestDto {
  @ApiProperty({ example: 'acc-0193f-current' })
  @IsString()
  @IsNotEmpty()
  fromAccountId: string;

  @ApiProperty({ enum: ['own', 'intra', 'raast', 'ibft'], example: 'raast' })
  @IsIn(['own', 'intra', 'raast', 'ibft'])
  rail: 'own' | 'intra' | 'raast' | 'ibft';

  @ApiPropertyOptional({ example: 'ben-0193-usman' })
  @IsOptional()
  @IsString()
  beneficiaryId?: string;

  @ApiPropertyOptional({ example: 'acc-0193f-savings' })
  @IsOptional()
  @IsString()
  toAccountId?: string;

  @ApiProperty({ type: AmountDto })
  @ValidateNested()
  @Type(() => AmountDto)
  amount: AmountDto;
}

export class TransferQuoteResponseDto {
  @ApiProperty({ type: AmountDto })
  amount: AmountDto;

  @ApiProperty({ type: AmountDto })
  fee: AmountDto;

  @ApiProperty({ type: AmountDto })
  totalDebit: AmountDto;

  @ApiProperty({ example: '330000.00' })
  remainingDailyLimit: string;

  @ApiProperty({ example: false })
  requiresOtpChallenge: boolean;

  @ApiProperty({ example: false })
  coolingOffApplied: boolean;

  @ApiPropertyOptional({ example: '25000.00' })
  maxAllowedAmount?: string;
}

export class CreateTransferDto {
  @ApiProperty({ example: 'acc-0193f-current' })
  @IsString()
  @IsNotEmpty()
  fromAccountId: string;

  @ApiProperty({ enum: ['own', 'intra', 'raast', 'ibft'], example: 'raast' })
  @IsIn(['own', 'intra', 'raast', 'ibft'])
  rail: 'own' | 'intra' | 'raast' | 'ibft';

  @ApiPropertyOptional({
    description: 'Beneficiary ID required for intra, raast, and ibft transfers',
    example: 'ben-0193-usman',
  })
  @IsOptional()
  @IsString()
  beneficiaryId?: string;

  @ApiPropertyOptional({
    description: 'Destination Account ID required for own-account transfers',
    example: 'acc-0193f-savings',
  })
  @IsOptional()
  @IsString()
  toAccountId?: string;

  @ApiProperty({ type: AmountDto })
  @ValidateNested()
  @Type(() => AmountDto)
  amount: AmountDto;

  @ApiProperty({
    description: 'SBP Purpose Code (e.g. 0350: Family support)',
    example: '0350',
  })
  @IsString()
  @IsNotEmpty()
  purposeCode: string;

  @ApiPropertyOptional({
    description: 'Optional transfer note for the counterparty (max 35 chars)',
    example: 'Rent for November',
  })
  @IsOptional()
  @IsString()
  @MaxLength(35)
  note?: string;
}
