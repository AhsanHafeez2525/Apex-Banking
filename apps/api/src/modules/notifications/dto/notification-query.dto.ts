import { IsOptional, IsString, IsIn } from 'class-validator';

export class NotificationQueryDto {
  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsIn(['all', 'transaction', 'security', 'info'])
  category?: 'all' | 'transaction' | 'security' | 'info';
}
