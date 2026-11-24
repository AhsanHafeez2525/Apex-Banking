import { IsOptional, IsString, Matches } from 'class-validator';

export class MonthlyQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'month must be in YYYY-MM format',
  })
  month?: string;

  @IsOptional()
  @IsString()
  accountId?: string;
}
