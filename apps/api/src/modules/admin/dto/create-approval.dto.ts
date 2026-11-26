import { IsIn, IsNotEmpty, IsObject, IsString, Length } from 'class-validator';

export class CreateApprovalDto {
  @IsNotEmpty()
  @IsIn(['account.block', 'account.unblock', 'limit.change', 'kyc.override', 'payment.reversal'])
  actionType: 'account.block' | 'account.unblock' | 'limit.change' | 'kyc.override' | 'payment.reversal';

  @IsNotEmpty()
  @IsString()
  targetType: string;

  @IsNotEmpty()
  @IsString()
  targetId: string;

  @IsNotEmpty()
  @IsObject()
  payload: Record<string, any>;

  @IsNotEmpty()
  @IsString()
  @Length(10, 500)
  reason: string;
}
