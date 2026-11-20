import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class LoginChallengeDto {
  @ApiPropertyOptional({ example: 'device-iphone15-001', description: 'Device ID requesting login' })
  @IsOptional()
  @IsString()
  deviceId?: string;
}

export class LoginChallengeResponseDto {
  @ApiProperty({ example: 'a9f23cb18e204c...' })
  nonce: string;

  @ApiProperty({ example: 60, description: 'Seconds before nonce expires' })
  expiresIn: number;
}

export class LoginDto {
  @ApiProperty({
    example: '+923001234567',
    description: 'Mobile Number (+923001234567 or 03001234567) OR 13-digit CNIC (42101-1234567-1)',
  })
  @IsString()
  @IsNotEmpty()
  accountIdentifier: string;

  @ApiProperty({
    example: '582913',
    description: '6-digit MPIN',
  })
  @IsString()
  @Matches(/^[0-9]{6}$/, { message: 'PIN must be 6 digits.' })
  pin: string;

  @ApiPropertyOptional({ example: true, default: false })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;

  @ApiPropertyOptional({ example: 'device-iphone15-001' })
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiPropertyOptional({ example: 'a9f23cb18e204c...', description: 'Nonce from login/challenge' })
  @IsOptional()
  @IsString()
  nonce?: string;
}

export class LoginResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjYtMTEiLCJ0eXAiOiJKV1QifQ...' })
  accessToken: string;

  @ApiProperty({ example: 'rf_0193f1cc-7b89-7000-8000-000000000004' })
  refreshToken: string;

  @ApiProperty({ example: 600, description: 'Access token validity in seconds (10 mins)' })
  expiresIn: number;

  @ApiProperty({
    example: {
      id: 'cust-0193f1cd-7b89-7000-8000-000000000005',
      fullName: 'Muhammad Hamza',
      phone: '+923001234567',
      cnic: '42101-1234567-1',
      status: 'active',
      accountId: 'acc-0193f1ce-7b89-7000-8000-000000000006',
      iban: 'PK36BANK00123456789012',
    },
  })
  customer: any;
}
