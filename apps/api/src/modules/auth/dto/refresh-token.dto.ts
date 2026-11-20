import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({ example: 'rf_0193f1cc-7b89-7000-8000-000000000004' })
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

export class RefreshTokenResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjYtMTEiLCJ0eXAiOiJKV1QifQ...' })
  accessToken: string;

  @ApiProperty({ example: 'rf_0193f1cf-7b89-7000-8000-000000000007' })
  refreshToken: string;

  @ApiProperty({ example: 600 })
  expiresIn: number;
}
