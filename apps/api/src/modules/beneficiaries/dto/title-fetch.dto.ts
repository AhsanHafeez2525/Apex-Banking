import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class TitleFetchRequestDto {
  @ApiProperty({ enum: ['intra', 'raast', 'ibft'], example: 'raast' })
  @IsIn(['intra', 'raast', 'ibft'])
  rail: 'intra' | 'raast' | 'ibft';

  @ApiProperty({
    description: 'Raast ID (mobile 03XXXXXXXXX), IBAN, or local account number',
    example: '03009876543',
  })
  @IsString()
  @IsNotEmpty()
  accountOrRaastId: string;

  @ApiPropertyOptional({
    description: 'Bank code from GET /v1/banks, required for IBFT non-IBAN account numbers',
    example: 'HBL',
  })
  @IsOptional()
  @IsString()
  bankCode?: string;

  @ApiPropertyOptional({
    description: 'Optional expected payee name to compute name mismatch warning',
    example: 'Usman Khan',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  expectedName?: string;
}

export class TitleFetchBankDto {
  @ApiProperty({ example: 'HBL' })
  code: string;

  @ApiProperty({ example: 'Habib Bank Limited' })
  name: string;
}

export class TitleFetchResponseDto {
  @ApiProperty({ example: '0193tf-usman-01' })
  titleFetchId: string;

  @ApiProperty({ example: 'tt_eyJhbGciOiJIUzI1Ni...' })
  titleToken: string;

  @ApiProperty({ example: 'MUHAMMAD USMAN KHAN' })
  title: string;

  @ApiProperty({ example: '0300 •••• 543' })
  maskedAccount: string;

  @ApiProperty({ type: TitleFetchBankDto })
  bank: TitleFetchBankDto;

  @ApiProperty({ example: 'raast' })
  rail: string;

  @ApiProperty({
    enum: ['match', 'partial', 'mismatch', 'not_checked'],
    example: 'match',
  })
  nameMatch: 'match' | 'partial' | 'mismatch' | 'not_checked';

  @ApiProperty({ example: '2026-11-24T16:15:00Z' })
  expiresAt: string;

  @ApiProperty({ example: 600 })
  titleTokenExpiresIn: number;
}
