import { IsPhoneNumber } from 'class-validator';

export class SendSmsDto {
  @IsPhoneNumber('CN')
  phone: string;
}
