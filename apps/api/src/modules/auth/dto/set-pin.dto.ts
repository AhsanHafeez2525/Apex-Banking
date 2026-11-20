import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class SetPinDto {
  @ApiProperty({ example: 'device-iphone15-001' })
  @IsString()
  @IsNotEmpty()
  deviceId: string;

  @ApiProperty({
    example: '582913',
    description: '6-digit MPIN. Cannot be sequential (123456) or repetitive (111111).',
  })
  @IsString()
  @Matches(/^[0-9]{6}$/, { message: 'PIN must be exactly 6 digits.' })
  pin: string;

  @ApiPropertyOptional({ example: '582913', description: 'Confirmation PIN' })
  @IsOptional()
  @IsString()
  confirmPin?: string;

  @ApiPropertyOptional({ example: 'c4a8b792e9d3450a89d71...', description: 'Nonce returned during device registration' })
  @IsOptional()
  @IsString()
  nonce?: string;
}

export class SetPinResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjYtMTEiLCJ0eXAiOiJKV1QifQ...' })
  accessToken: string;

  @ApiProperty({ example: 'rf_0193f1cc-7b89-7000-8000-000000000004' })
  refreshToken: string;

  @ApiProperty({ example: 600, description: 'Access token lifetime in seconds (10 mins)' })
  expiresIn: number;

  @ApiProperty({
    example: {
      id: 'cust-0193f1cd-7b89-7000-8000-000000000005',
      fullName: 'Muhammad Hamza',
      phone: '+923001234567',
      cnic: '42101-1234567-1',
      status: 'active',
      iban: 'PK36BANK00123456789012',
    },
  })
  customer: any;
}
