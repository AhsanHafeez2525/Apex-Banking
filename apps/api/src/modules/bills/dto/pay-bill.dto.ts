import { Type } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { AmountDto } from '../../transfers/dto/transfer-quote.dto.js';

export class PayBillDto {
  @IsString()
  @IsNotEmpty()
  inquiryRef: string;

  @IsString()
  @IsNotEmpty()
  fromAccountId: string;

  @ValidateNested()
  @Type(() => AmountDto)
  amount: AmountDto;

  @IsOptional()
  @IsString()
  challengeId?: string;
}

export interface BillPaymentResponseDto {
  paymentId: string;
  status: 'completed' | 'pending' | 'failed' | 'initiated';
  aggregatorRef: string;
  stan: string;
  inquiryRef: string;
  biller: {
    id: string;
    name: string;
    fullName: string;
    category: string;
  };
  consumerNo: string;
  consumerNoMasked: string;
  customerName: string;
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
