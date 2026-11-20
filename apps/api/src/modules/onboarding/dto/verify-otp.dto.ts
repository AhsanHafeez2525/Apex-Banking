import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class VerifyOtpDto {
  @ApiProperty({
    example: '0193f1c2-7b89-7000-8000-000000000001',
    description: 'The challengeId returned by POST /v1/onboarding/otp',
  })
  @IsString()
  @IsNotEmpty()
  challengeId: string;

  @ApiProperty({
    example: '+923001234567',
    description: 'The mobile number registered in the challenge',
  })
  @IsString()
  @Matches(/^\+923[0-9]{9}$/, {
    message: 'phone must be a valid Pakistani mobile number starting with +923 followed by 9 digits',
  })
  phone: string;

  @ApiProperty({
    example: '582913',
    description: 'The 6-digit numeric OTP code',
  })
  @IsString()
  @Matches(/^[0-9]{6}$/, {
    message: 'code must be exactly 6 digits',
  })
  code: string;
}

export class VerifyOtpResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjYtMTEiLCJ0eXAiOiJKV1QifQ...',
    description: 'Scoped onboarding token unlocking KYC and device binding',
  })
  onboardingToken: string;

  @ApiProperty({ example: 1800, description: 'Token validity in seconds (30 mins)' })
  expiresIn: number;

  @ApiProperty({
    example: 'kyc',
    enum: ['kyc', 'resume_kyc', 'login'],
    description: 'Next screen to navigate: kyc (new customer) or login (already registered)',
  })
  next: 'kyc' | 'resume_kyc' | 'login';

  @ApiProperty({ example: '0193f1c5-7b89-7000-8000-000000000002' })
  onboardingSessionId: string;
}
