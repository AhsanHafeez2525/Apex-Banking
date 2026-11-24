import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';

export class BillInquiryDto {
  @IsString()
  @IsNotEmpty()
  billerId: string;

  @IsString()
  @Length(4, 32)
  @Matches(/^[0-9A-Za-z\- ]+$/, { message: 'Consumer number contains invalid characters' })
  consumerNo: string;
}

export interface BillInquiryResponseDto {
  inquiryRef: string;
  biller: {
    id: string;
    name: string;
    fullName: string;
    category: string;
    consumerNoLabel: string;
  };
  consumerNo: string;
  consumerNoMasked: string;
  customerName: string;
  status: 'unpaid' | 'paid' | 'overdue' | 'partially_paid';
  amountDue: { amount: string; currency: string };
  amountAfterDue: { amount: string; currency: string };
  dueDate: string;
  billingMonth: string;
  partialAllowed: boolean;
  expiresAt: string;
}
