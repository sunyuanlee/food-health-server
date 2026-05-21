import { IsString, IsNotEmpty } from 'class-validator';

export class PhoneLoginDto {
  @IsString()
  @IsNotEmpty()
  token: string; // 阿里云号码认证 SDK 返回的 accessCode / loginToken
}
