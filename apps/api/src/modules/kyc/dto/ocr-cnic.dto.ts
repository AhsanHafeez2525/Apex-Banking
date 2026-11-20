import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class OcrCnicBase64Dto {
  @ApiPropertyOptional({
    description: 'Base64-encoded image string of CNIC card (front or back)',
    example: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD...',
  })
  @IsOptional()
  @IsString()
  imageBase64?: string;
}

export class OcrCnicResponseDto {
  @ApiPropertyOptional({ example: '42101-1234567-1' })
  cnic?: string;

  @ApiPropertyOptional({ example: 'Muhammad Hamza' })
  name?: string;

  @ApiPropertyOptional({ example: 'Tariq Mehmood' })
  fatherName?: string;

  @ApiPropertyOptional({ example: '1995-08-14' })
  dob?: string;

  @ApiPropertyOptional({ example: '2020-08-14' })
  issueDate?: string;

  @ApiPropertyOptional({ example: '2030-08-14' })
  expiryDate?: string;

  @ApiProperty({ example: 94.5, description: 'OCR confidence score percentage' })
  confidence: number;

  @ApiProperty({ example: 'PAKISTAN NATIONAL IDENTITY CARD ...', description: 'Raw recognized text' })
  rawText: string;
}
