import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateAlertDto {
  @IsOptional()
  @IsIn(['open', 'assigned', 'closed_legitimate', 'closed_false_positive', 'escalated'])
  status?: 'open' | 'assigned' | 'closed_legitimate' | 'closed_false_positive' | 'escalated';

  @IsOptional()
  @IsString()
  assigneeId?: string;

  @IsOptional()
  @IsString()
  resolutionNote?: string;
}
