import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class ChangePinDto {
  @ApiProperty({
    example: '+923001234567',
    description: 'Customer Mobile Number (+923001234567) or CNIC',
  })
  @IsString()
  @IsNotEmpty()
  accountIdentifier: string;

  @ApiProperty({ example: '839201', description: 'Current 6-digit MPIN' })
  @IsString()
  @Matches(/^[0-9]{6}$/, { message: 'currentPin must be 6 digits' })
  currentPin: string;

  @ApiProperty({ example: '492018', description: 'New 6-digit MPIN' })
  @IsString()
  @Matches(/^[0-9]{6}$/, { message: 'newPin must be 6 digits' })
  newPin: string;

  @ApiPropertyOptional({ example: '492018' })
  @IsOptional()
  @IsString()
  confirmPin?: string;
}

export class ChangePinResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'PIN changed successfully.' })
  message: string;
}
