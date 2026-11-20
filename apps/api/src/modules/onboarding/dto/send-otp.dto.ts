import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';

export class ConsentItemDto {
  @ApiProperty({ example: 'terms', description: 'Consent type: terms | nadra_verification' })
  @IsString()
  @IsNotEmpty()
  type: string;

  @ApiProperty({ example: '2026-11', description: 'Policy version accepted' })
  @IsString()
  @IsNotEmpty()
  version: string;
}

export class SendOtpDto {
  @ApiProperty({
    example: '+923001234567',
    description: 'Pakistani mobile number in E.164 format (+92 3XX XXXXXXX)',
  })
  @IsString()
  @Matches(/^\+923[0-9]{9}$/, {
    message: 'phone must be a valid Pakistani mobile number starting with +923 followed by 9 digits',
  })
  phone: string;

  @ApiPropertyOptional({
    example: 'onboarding',
    enum: ['onboarding', 'device_change', 'step_up'],
    default: 'onboarding',
  })
  @IsOptional()
  @IsEnum(['onboarding', 'device_change', 'step_up'])
  purpose?: 'onboarding' | 'device_change' | 'step_up' = 'onboarding';

  @ApiProperty({
    type: [ConsentItemDto],
    description: 'Mandatory consents: terms and nadra_verification',
    example: [
      { type: 'terms', version: '2026-11' },
      { type: 'nadra_verification', version: '2026-11' },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConsentItemDto)
  consents: ConsentItemDto[];

  @ApiPropertyOptional({
    example: '0193f1c2-7b89-7000-8000-000000000001',
    description: 'Existing challengeId if requesting a resend',
  })
  @IsOptional()
  @IsString()
  challengeId?: string;
}

export class SendOtpResponseDto {
  @ApiProperty({ example: '0193f1c2-7b89-7000-8000-000000000001' })
  challengeId: string;

  @ApiProperty({ example: 120, description: 'OTP validity in seconds' })
  expiresIn: number;

  @ApiProperty({ example: 60, description: 'Seconds to wait before resend is allowed' })
  resendAfter: number;

  @ApiProperty({ example: 6, description: 'Length of the OTP code' })
  codeLength: number;

  @ApiProperty({ example: 'twilio_whatsapp', description: 'Delivery channel used' })
  channel: string;

  @ApiPropertyOptional({
    example: '582913',
    description: 'Cleartext code provided in development mode for easy API/mobile testing',
  })
  debugCode?: string;
}
