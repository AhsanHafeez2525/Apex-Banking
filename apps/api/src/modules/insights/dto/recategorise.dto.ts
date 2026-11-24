import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RecategoriseDto {
  @IsNotEmpty()
  @IsString()
  category: string;

  @IsOptional()
  @IsBoolean()
  applyToMerchant?: boolean = true;
}
