import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class VerifyNadraDto {
  @ApiProperty({
    example: 'kyc-0193f1c8-7b89-7000-8000-000000000003',
    description: 'The KYC caseId returned by init-kyc',
  })
  @IsString()
  @IsNotEmpty()
  caseId: string;

  @ApiProperty({
    example: '42101-1234567-1',
    description: '13-digit Pakistani CNIC number (with or without dashes)',
  })
  @IsString()
  @Matches(/^\d{5}-?\d{7}-?\d{1}$/, {
    message: 'cnic must be 13 digits (format: XXXXX-XXXXXXX-X)',
  })
  cnic: string;

  @ApiPropertyOptional({ example: 'Muhammad Hamza', description: 'Citizen full name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: '1995-08-14', description: 'Date of Birth (YYYY-MM-DD)' })
  @IsOptional()
  @IsString()
  dob?: string;

  @ApiPropertyOptional({ example: '2020-05-10', description: 'CNIC Date of Issue' })
  @IsOptional()
  @IsString()
  issueDate?: string;
}

export class VerifyNadraResponseDto {
  @ApiProperty({ example: 'kyc-0193f1c8-7b89-7000-8000-000000000003' })
  caseId: string;

  @ApiProperty({
    example: 'approved',
    enum: ['approved', 'rejected', 'manual_review', 'pending_external'],
  })
  status: string;

  @ApiProperty({ example: 100, description: 'Matching score percentage' })
  matchScore: number;

  @ApiProperty({ example: 'Citizen verified successfully with 100% confidence via NADRA Verisys.' })
  message: string;

  @ApiPropertyOptional({
    example: 'device_bind',
    description: 'Next step in onboarding flow',
  })
  next?: string;

  @ApiPropertyOptional({
    description: 'Verified NADRA Citizen record',
    example: {
      cnic: '42101-1234567-1',
      fullName: 'Muhammad Hamza',
      fatherName: 'Tariq Mehmood',
      gender: 'MALE',
      dob: '1995-08-14',
      issueDate: '2020-05-10',
      expiryDate: '2030-05-10',
      permanentAddress: 'House 14-B, Street 3, Gulberg III, Lahore, Pakistan',
      verisysRef: 'NADRA-K8L9P2M',
    },
  })
  citizen?: any;
}
