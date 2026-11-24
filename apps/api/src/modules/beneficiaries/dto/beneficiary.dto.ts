import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Length, Matches } from 'class-validator';

export class BankDto {
  @ApiProperty({ example: 'HBL' })
  code: string;

  @ApiProperty({ example: 'Habib Bank Limited' })
  name: string;

  @ApiProperty({ example: '588974' })
  imd: string;

  @ApiProperty({ example: ['raast', 'ibft'] })
  rails: string[];

  @ApiProperty({ example: true })
  active: boolean;
}

export class BanksListResponseDto {
  @ApiProperty({ type: [BankDto] })
  data: BankDto[];
}

export class MoneyDto {
  @ApiProperty({ example: '25000.00' })
  amount: string;

  @ApiProperty({ example: 'PKR' })
  currency: string;
}

export class BeneficiaryDto {
  @ApiProperty({ example: 'ben-0193-usman' })
  id: string;

  @ApiProperty({ example: 'raast' })
  rail: string;

  @ApiProperty({ example: 'Usman Khan' })
  nickname: string;

  @ApiProperty({ example: 'MUHAMMAD USMAN KHAN' })
  title: string;

  @ApiPropertyOptional({ example: 'HBL' })
  bankCode?: string;

  @ApiPropertyOptional({ example: 'Habib Bank Limited' })
  bankName?: string;

  @ApiProperty({ example: '0300 •••• 543' })
  maskedAccount: string;

  @ApiProperty({ enum: ['cooling', 'active'], example: 'cooling' })
  status: 'cooling' | 'active';

  @ApiPropertyOptional({ example: '2026-11-24T22:30:00Z' })
  coolingUntil?: string;

  @ApiPropertyOptional({ type: MoneyDto })
  coolingLimit?: MoneyDto;

  @ApiPropertyOptional({ example: null })
  lastUsedAt?: string | null;

  @ApiProperty({ example: '2026-11-24T16:30:00Z' })
  createdAt: string;
}

export class BeneficiariesListResponseDto {
  @ApiProperty({ type: [BeneficiaryDto] })
  data: BeneficiaryDto[];

  @ApiPropertyOptional({ example: null })
  nextCursor?: string | null;
}

export class CreateBeneficiaryRequestDto {
  @ApiPropertyOptional({
    description: 'Title token returned from POST /v1/title-fetch',
    example: 'tt_eyJhbGciOiJIUzI1Ni...',
  })
  @IsOptional()
  @IsString()
  titleToken?: string;

  @ApiPropertyOptional({
    description: 'Title fetch ID returned from POST /v1/title-fetch',
    example: '0193tf-usman-01',
  })
  @IsOptional()
  @IsString()
  titleFetchId?: string;

  @ApiProperty({
    description: 'User-assigned nickname for this payee (1-32 characters)',
    example: 'Usman Bhai',
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 32)
  @Matches(/^[\w\s.\-']+$/, {
    message: 'Nickname can only contain letters, numbers, spaces, dots, hyphens, and apostrophes',
  })
  nickname: string;
}

export class UpdateBeneficiaryNicknameDto {
  @ApiProperty({
    description: 'Updated nickname (1-32 characters)',
    example: 'Usman Office',
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 32)
  nickname: string;
}
