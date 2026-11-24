import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AmountDto } from './transfer-quote.dto.js';

export class CounterpartyDto {
  @ApiProperty({ example: 'MUHAMMAD USMAN KHAN' })
  title: string;

  @ApiPropertyOptional({ example: 'Habib Bank Limited' })
  bankName?: string;

  @ApiProperty({ example: '0300 •••• 543' })
  maskedAccount: string;
}

export class TransferResponseDto {
  @ApiProperty({ example: 'trf-0193f3c0-usman' })
  id: string;

  @ApiProperty({
    enum: ['initiated', 'pending', 'completed', 'failed', 'reversed'],
    example: 'completed',
  })
  status: 'initiated' | 'pending' | 'completed' | 'failed' | 'reversed';

  @ApiProperty({ example: 'raast' })
  rail: string;

  @ApiProperty({ type: AmountDto })
  amount: AmountDto;

  @ApiProperty({ type: AmountDto })
  fee: AmountDto;

  @ApiProperty({ type: AmountDto })
  totalDebit: AmountDto;

  @ApiProperty({ type: CounterpartyDto })
  counterparty: CounterpartyDto;

  @ApiPropertyOptional({ example: 'RRN602614857302' })
  networkRef?: string;

  @ApiPropertyOptional({ example: '849102' })
  stan?: string;

  @ApiPropertyOptional({ example: 'RAIL_REJECTED' })
  failureCode?: string;

  @ApiPropertyOptional({ example: 'PENDING_CONFIRMATION' })
  statusNote?: string;

  @ApiProperty({ example: '2026-11-24T16:15:02Z' })
  createdAt: string;

  @ApiPropertyOptional({ example: '2026-11-24T16:15:03Z' })
  completedAt?: string;
}

export class ParticipantMaskedDto {
  @ApiProperty({ example: 'HAMZA TARIQ' })
  name: string;

  @ApiProperty({ example: 'PK36 •••• •••• 6702' })
  maskedAccount: string;
}

export class ReceiptResponseDto {
  @ApiProperty({ example: 'trf-0193f3c0-usman' })
  paymentId: string;

  @ApiProperty({
    enum: ['initiated', 'pending', 'completed', 'failed', 'reversed'],
    example: 'completed',
  })
  status: 'initiated' | 'pending' | 'completed' | 'failed' | 'reversed';

  @ApiProperty({ type: AmountDto })
  amount: AmountDto;

  @ApiProperty({ type: AmountDto })
  fee: AmountDto;

  @ApiProperty({ type: AmountDto })
  totalDebit: AmountDto;

  @ApiProperty({ type: ParticipantMaskedDto })
  from: ParticipantMaskedDto;

  @ApiProperty({ type: CounterpartyDto })
  to: CounterpartyDto;

  @ApiProperty({ example: 'raast' })
  rail: string;

  @ApiPropertyOptional({ example: 'RRN602614857302' })
  networkRef?: string;

  @ApiPropertyOptional({ example: '849102' })
  stan?: string;

  @ApiProperty({ example: 'Family support (0350)' })
  purpose: string;

  @ApiPropertyOptional({ example: 'November Rent' })
  note?: string;

  @ApiProperty({ example: '2026-11-24T16:15:02Z' })
  createdAt: string;

  @ApiPropertyOptional({ example: '2026-11-24T16:15:03Z' })
  completedAt?: string;

  @ApiPropertyOptional({ example: null })
  statusNote?: string | null;

  @ApiPropertyOptional({ example: null })
  failureCode?: string | null;
}

export class LimitItemDto {
  @ApiProperty({ example: '500000.00' })
  total: string;

  @ApiProperty({ example: '120000.00' })
  used: string;

  @ApiProperty({ example: '380000.00' })
  remaining: string;

  @ApiProperty({ example: 'PKR' })
  currency: string;
}

export class LimitsResponseDto {
  @ApiProperty({ type: LimitItemDto })
  daily: LimitItemDto;

  @ApiProperty({ type: LimitItemDto })
  perTransaction: LimitItemDto;

  @ApiProperty({ type: LimitItemDto })
  coolingOff: LimitItemDto;

  @ApiProperty({ example: '100000.00' })
  otpChallengeThreshold: string;
}

export class PurposeCodeDto {
  @ApiProperty({ example: '0350' })
  code: string;

  @ApiProperty({ example: 'Family support' })
  label: string;

  @ApiProperty({ example: '0350 - Family support' })
  display: string;
}

export class RailInfoDto {
  @ApiProperty({ example: 'raast' })
  rail: string;

  @ApiProperty({ example: 'Raast P2P (instant, any bank)' })
  name: string;

  @ApiProperty({ example: true })
  enabled: boolean;

  @ApiProperty({ example: '0.00' })
  fee: string;

  @ApiProperty({ example: 'Instant' })
  speed: string;
}

export class RailsResponseDto {
  @ApiProperty({ type: [RailInfoDto] })
  rails: RailInfoDto[];

  @ApiProperty({ type: [PurposeCodeDto] })
  purposeCodes: PurposeCodeDto[];
}
