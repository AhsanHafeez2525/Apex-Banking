import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class InitKycDto {
  @ApiProperty({
    example: 'eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'The onboardingToken received from successful OTP verification',
  })
  @IsString()
  @IsNotEmpty()
  onboardingToken: string;
}

export class InitKycResponseDto {
  @ApiProperty({ example: 'kyc-0193f1c8-7b89-7000-8000-000000000003' })
  caseId: string;

  @ApiProperty({ example: 'started', enum: ['started', 'documents_submitted', 'checks_running', 'approved'] })
  status: string;

  @ApiProperty({
    example: [
      { docType: 'cnic_front', uploadUrl: '/v1/onboarding/kyc/ocr' },
      { docType: 'cnic_back', uploadUrl: '/v1/onboarding/kyc/ocr' },
      { docType: 'selfie', uploadUrl: '/v1/onboarding/kyc/ocr' },
    ],
  })
  requiredDocuments: Array<{ docType: string; uploadUrl: string }>;
}
