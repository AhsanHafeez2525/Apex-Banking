import { Type } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, Matches, ValidateNested } from 'class-validator';
import { AmountDto } from '../../transfers/dto/transfer-quote.dto.js';

export class TopupDto {
  @IsString()
  @IsNotEmpty()
  billerId: string;

  @IsString()
  @Matches(/^03\d{9}$/, { message: 'Mobile number must be a valid 11-digit Pakistani number starting with 03' })
  msisdn: string;

  @ValidateNested()
  @Type(() => AmountDto)
  amount: AmountDto;

  @IsString()
  @IsNotEmpty()
  fromAccountId: string;

  @IsOptional()
  @IsString()
  challengeId?: string;
}

export interface TopupResponseDto {
  topupId: string;
  status: 'completed' | 'pending' | 'failed' | 'initiated';
  aggregatorRef: string;
  stan: string;
  operator: string;
  msisdn: string;
  amount: { amount: string; currency: string };
  fee: { amount: string; currency: string };
  totalDebit: { amount: string; currency: string };
  fromAccount: {
    id: string;
    maskedIban: string;
  };
  createdAt: string;
  completedAt?: string;
}
