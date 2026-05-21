import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import Dypnsapi20170525, { GetMobileRequest } from '@alicloud/dypnsapi20170525';
import Dysmsapi20170525, {
  SendSmsRequest,
} from '@alicloud/dysmsapi20170525';
import OpenApi, { Config as OpenApiConfig } from '@alicloud/openapi-client';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { PhoneLoginDto } from './dto/phone-login.dto';
import { SendSmsDto } from './dto/send-sms.dto';
import { SmsLoginDto } from './dto/sms-login.dto';
import { JwtPayload } from './strategies/jwt.strategy';

const BCRYPT_ROUNDS = 10;
const REFRESH_TOKEN_EXPIRES_DAYS = 30;
const ACCESS_TOKEN_EXPIRES = '2h';

/** 短信验证码内存缓存（生产环境应替换为 Redis） */
interface SmsRecord {
  code: string;
  expiresAt: number;  // Date.now() + TTL
  attempts: number;   // 已验证失败次数
}
const SMS_CODE_TTL_MS = 5 * 60 * 1000;   // 5 分钟
const SMS_MAX_ATTEMPTS = 5;              // 最多验证 5 次
const SMS_RESEND_INTERVAL_MS = 60 * 1000; // 60 秒内禁止重复发送
const smsStore = new Map<string, SmsRecord>();

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });
    if (existing) {
      throw new ConflictException('该手机号已注册');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.prisma.user.create({
      data: {
        phone: dto.phone,
        passwordHash,
        nickname: dto.nickname,
        city: dto.city,
      },
    });

    return this._issueTokens(user.id, user.phone);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('手机号或密码错误');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatch) {
      throw new UnauthorizedException('手机号或密码错误');
    }

    return this._issueTokens(user.id, user.phone);
  }

  async phoneLogin(dto: PhoneLoginDto) {
    let phone: string;
    try {
      phone = await this._getMobileFromToken(dto.token);
      console.log('[phoneLogin] getMobile OK, phone:', phone);
    } catch (e) {
      console.error('[phoneLogin] getMobile failed:', e);
      throw e;
    }

    // 查找已有用户，不存在则自动注册（免密）
    let user: any;
    try {
      user = await this.prisma.user.findUnique({ where: { phone } });
      console.log(
        '[phoneLogin] findUnique result:',
        user ? `found id=${user.id}` : 'not found',
      );
    } catch (e) {
      console.error('[phoneLogin] findUnique failed:', e);
      throw e;
    }
    if (!user) {
      try {
        user = await this.prisma.user.create({
          data: {
            phone,
            passwordHash: null,
            nickname: `用户${phone.slice(-4)}`,
          },
        });
        console.log('[phoneLogin] created user id:', user.id);
      } catch (e) {
        console.error('[phoneLogin] create user failed:', e);
        throw e;
      }
    }

    try {
      const tokens = await this._issueTokens(user.id, user.phone);
      console.log('[phoneLogin] issueTokens OK');
      return tokens;
    } catch (e) {
      console.error('[phoneLogin] issueTokens failed:', e);
      throw e;
    }
  }

  // ── 短信验证码 ────────────────────────────────────────────────────────────

  async sendSmsCode(dto: SendSmsDto): Promise<void> {
    const { phone } = dto;
    const existing = smsStore.get(phone);

    // 60 秒内不允许重复发送
    if (existing && Date.now() < existing.expiresAt - SMS_CODE_TTL_MS + SMS_RESEND_INTERVAL_MS) {
      const wait = Math.ceil(
        (existing.expiresAt - SMS_CODE_TTL_MS + SMS_RESEND_INTERVAL_MS - Date.now()) / 1000,
      );
      throw new HttpException(`请 ${wait} 秒后再试`, HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    smsStore.set(phone, {
      code,
      expiresAt: Date.now() + SMS_CODE_TTL_MS,
      attempts: 0,
    });

    await this._sendSms(phone, code);
  }

  async smsLogin(dto: SmsLoginDto) {
    const { phone, code } = dto;
    const record = smsStore.get(phone);

    if (!record || Date.now() > record.expiresAt) {
      throw new BadRequestException('验证码不存在或已过期，请重新获取');
    }
    if (record.attempts >= SMS_MAX_ATTEMPTS) {
      smsStore.delete(phone);
      throw new BadRequestException('验证码已失效，请重新获取');
    }
    if (record.code !== code) {
      record.attempts += 1;
      throw new BadRequestException('验证码错误');
    }

    // 验证通过，立即删除（一次性使用）
    smsStore.delete(phone);

    let user = await this.prisma.user.findUnique({ where: { phone } });
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          phone,
          passwordHash: null,
          nickname: `用户${phone.slice(-4)}`,
        },
      });
    }
    return this._issueTokens(user.id, user.phone);
  }

  async refreshTokens(rawRefreshToken: string) {
    const tokenRecord = await this.prisma.refreshToken.findUnique({
      where: { token: rawRefreshToken },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token 已失效，请重新登录');
    }

    // 轮换：删旧的，发新的
    await this.prisma.refreshToken.delete({ where: { id: tokenRecord.id } });
    return this._issueTokens(tokenRecord.user.id, tokenRecord.user.phone);
  }

  async logout(rawRefreshToken: string) {
    await this.prisma.refreshToken.deleteMany({
      where: { token: rawRefreshToken },
    });
  }

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        nickname: true,
        avatarUrl: true,
        bio: true,
        city: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('用户不存在');
    return user;
  }

  // ── 私有 ──────────────────────────────────────────────────────────────────

  private _createDypnsClient(): Dypnsapi20170525 {
    const config = new OpenApiConfig({
      accessKeyId: process.env.ALI_ACCESS_KEY_ID,
      accessKeySecret: process.env.ALI_ACCESS_KEY_SECRET,
      endpoint: 'dypnsapi.aliyuncs.com',
    });
    return new Dypnsapi20170525(config);
  }

  private _createDysmsClient(): Dysmsapi20170525 {
    const config = new OpenApiConfig({
      accessKeyId: process.env.ALI_ACCESS_KEY_ID,
      accessKeySecret: process.env.ALI_ACCESS_KEY_SECRET,
      endpoint: 'dysmsapi.aliyuncs.com',
    });
    return new Dysmsapi20170525(config);
  }

  private async _sendSms(phone: string, code: string): Promise<void> {
    const client = this._createDysmsClient();
    const request = new SendSmsRequest({
      phoneNumbers: phone,
      signName: process.env.ALI_SMS_SIGN_NAME,
      templateCode: process.env.ALI_SMS_TEMPLATE_CODE,
      templateParam: JSON.stringify({ code }),
    });
    let response: Awaited<ReturnType<typeof client.sendSms>>;
    try {
      response = await client.sendSms(request);
    } catch (err: any) {
      throw new BadRequestException(
        `短信发送失败: ${err?.message ?? err?.code ?? 'SDK error'}`,
      );
    }
    if (response.body?.code !== 'OK') {
      throw new BadRequestException(
        `短信发送失败: ${response.body?.message ?? response.body?.code ?? 'unknown'}`,
      );
    }
  }

  private async _getMobileFromToken(token: string): Promise<string> {
    const client = this._createDypnsClient();
    const request = new GetMobileRequest({ accessToken: token });
    let response: Awaited<ReturnType<typeof client.getMobile>>;
    try {
      response = await client.getMobile(request);
    } catch (err: any) {
      throw new UnauthorizedException(
        `号码认证失败: ${err?.message ?? err?.code ?? 'SDK error'}`,
      );
    }
    const body = response.body;

    if (!body || body.code !== 'OK') {
      throw new UnauthorizedException(
        `号码认证失败: ${body?.message ?? body?.code ?? 'unknown'}`,
      );
    }

    const mobile = body.getMobileResultDTO?.mobile;
    if (!mobile) {
      throw new UnauthorizedException('号码认证失败: 未返回手机号');
    }
    return mobile;
  }

  private async _issueTokens(userId: number, phone: string) {
    const payload: JwtPayload = { sub: userId, phone };
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: ACCESS_TOKEN_EXPIRES,
    });

    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRES_DAYS);

    await this.prisma.refreshToken.create({
      data: { token: rawRefreshToken, userId, expiresAt },
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRES,
    };
  }
}
