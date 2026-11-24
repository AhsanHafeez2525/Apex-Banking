import { IsOptional, IsString, IsIn } from 'class-validator';

export class BranchQueryDto {
  @IsOptional()
  @IsString()
  lat?: string;

  @IsOptional()
  @IsString()
  lng?: string;

  @IsOptional()
  @IsString()
  radiusKm?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsIn(['all', 'atm', 'branch'])
  type?: 'all' | 'atm' | 'branch';
}
