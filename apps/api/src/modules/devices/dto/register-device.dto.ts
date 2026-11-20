import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RegisterDeviceDto {
  @ApiProperty({ example: 'device-iphone15-001', description: 'Unique device identifier' })
  @IsString()
  @IsNotEmpty()
  deviceId: string;

  @ApiProperty({ example: 'ios', description: 'Platform: ios | android' })
  @IsString()
  @IsNotEmpty()
  platform: string;

  @ApiProperty({ example: 'iPhone 15 Pro', description: 'Device model' })
  @IsString()
  @IsNotEmpty()
  model: string;

  @ApiProperty({ example: '17.5.1', description: 'OS Version' })
  @IsString()
  @IsNotEmpty()
  osVersion: string;

  @ApiProperty({ example: '1.0.0', description: 'Banking App Version' })
  @IsString()
  @IsNotEmpty()
  appVersion: string;

  @ApiPropertyOptional({
    example: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
    description: 'Hardware-backed P-256 Public Key (Secure Enclave / Android Keystore)',
  })
  @IsOptional()
  @IsString()
  publicKey?: string;
}

export class RegisterDeviceResponseDto {
  @ApiProperty({ example: 'device-iphone15-001' })
  deviceId: string;

  @ApiProperty({ example: 'pending_pin', enum: ['pending_pin', 'active'] })
  status: string;

  @ApiProperty({
    example: { nonce: 'c4a8b792e9d3450a89d71...', expiresIn: 120 },
  })
  pinChallenge: {
    nonce: string;
    expiresIn: number;
  };
}
