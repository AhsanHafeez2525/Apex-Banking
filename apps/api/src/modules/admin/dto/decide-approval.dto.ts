import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class DecideApprovalDto {
  @IsNotEmpty()
  @IsIn(['approved', 'rejected'])
  decision: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  note?: string;
}
