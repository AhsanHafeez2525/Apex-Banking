import { IsIn, IsNotEmpty, IsString, Length } from 'class-validator';

export class RevealPiiDto {
  @IsNotEmpty()
  @IsIn(['cnic', 'phone', 'iban', 'dob'])
  field: string;

  @IsNotEmpty()
  @IsString()
  @Length(10, 300)
  reason: string;
}
