import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class ForgotPinRequestDto {
  @ApiProperty({
    example: '+923001234567',
    description: 'Registered Pakistani mobile number',
  })
  @IsString()
  @Matches(/^\+923[0-9]{9}$/, {
    message: 'phone must be a valid Pakistani mobile number (+92 3XX XXXXXXX)',
  })
  phone: string;

  @ApiProperty({
    example: '42101-1234567-1',
    description: '13-digit registered CNIC number',
  })
  @IsString()
  @Matches(/^\d{5}-?\d{7}-?\d{1}$/, {
    message: 'cnic must be 13 digits (format: XXXXX-XXXXXXX-X)',
  })
  cnic: string;
}

export class ForgotPinRequestResponseDto {
  @ApiProperty({ example: '0193f1d2-7b89-7000-8000-000000000008' })
  challengeId: string;

  @ApiProperty({ example: 120, description: 'Seconds before OTP expires' })
  expiresIn: number;

  @ApiProperty({ example: 'twilio_whatsapp' })
  channel: string;

  @ApiPropertyOptional({ example: '582913', description: 'Dev simulator cleartext OTP' })
  debugCode?: string;
}

export class ResetPinDto {
  @ApiProperty({ example: '0193f1d2-7b89-7000-8000-000000000008' })
  @IsString()
  @IsNotEmpty()
  challengeId: string;

  @ApiProperty({ example: '+923001234567' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: '582913', description: '6-digit OTP code' })
  @IsString()
  @Matches(/^[0-9]{6}$/, { message: 'otp must be 6 digits' })
  otp: string;

  @ApiProperty({ example: '492018', description: 'New 6-digit MPIN' })
  @IsString()
  @Matches(/^[0-9]{6}$/, { message: 'newPin must be 6 digits' })
  newPin: string;

  @ApiPropertyOptional({ example: '492018' })
  @IsOptional()
  @IsString()
  confirmPin?: string;
}

export class ResetPinResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'PIN has been reset successfully. Please login with your new PIN.' })
  message: string;
}
