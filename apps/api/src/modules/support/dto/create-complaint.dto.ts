import { IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';

export class CreateComplaintDto {
  @IsNotEmpty()
  @IsString()
  categoryId: string;

  @IsNotEmpty()
  @IsString()
  @Length(5, 100)
  subject: string;

  @IsNotEmpty()
  @IsString()
  @Length(20, 2000)
  description: string;

  @IsOptional()
  @IsString()
  transactionId?: string;
}
