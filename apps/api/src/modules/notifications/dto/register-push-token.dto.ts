import { IsIn, IsNotEmpty, IsString, Length, Matches } from 'class-validator';

export class RegisterPushTokenDto {
  @IsNotEmpty()
  @IsString()
  @Length(10, 512)
  token: string;

  @IsNotEmpty()
  @IsIn(['expo', 'fcm', 'apns'])
  provider: 'expo' | 'fcm' | 'apns';

  @IsNotEmpty()
  @IsIn(['ios', 'android'])
  platform: 'ios' | 'android';

  @IsNotEmpty()
  @Matches(/^\d+\.\d+\.\d+$/, {
    message: 'appVersion must be in semver format (e.g. 1.0.0)',
  })
  appVersion: string;
}
