import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';

export class SaveBillerDto {
  @IsString()
  @IsNotEmpty()
  billerId: string;

  @IsString()
  @Length(4, 32)
  consumerNo: string;

  @IsString()
  @Length(1, 30)
  @Matches(/^[0-9A-Za-z\s\-_.]+$/, { message: 'Nickname contains invalid characters' })
  nickname: string;
}

export class UpdateSavedBillerDto {
  @IsString()
  @Length(1, 30)
  @Matches(/^[0-9A-Za-z\s\-_.]+$/, { message: 'Nickname contains invalid characters' })
  nickname: string;
}

export interface SavedBillerResponseDto {
  id: string;
  billerId: string;
  biller: {
    id: string;
    name: string;
    fullName: string;
    category: string;
    consumerNoLabel: string;
    logoKey?: string;
    status: string;
  };
  consumerNo: string;
  consumerNoMasked: string;
  nickname: string;
  lastPaidAt?: string;
  lastAmount?: string;
  createdAt: string;
  updatedAt: string;
}
