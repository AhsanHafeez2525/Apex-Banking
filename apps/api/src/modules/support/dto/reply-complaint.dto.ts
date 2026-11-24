import { IsNotEmpty, IsString, Length } from 'class-validator';

export class ReplyComplaintDto {
  @IsNotEmpty()
  @IsString()
  @Length(2, 2000)
  body: string;
}
