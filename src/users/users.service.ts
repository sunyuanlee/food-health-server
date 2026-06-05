import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

const USER_SELECT = {
  id: true,
  phone: true,
  nickname: true,
  avatarUrl: true,
  bio: true,
  city: true,
  healthGoals: true,
  createdAt: true,
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_SELECT,
    });
    if (!user) throw new NotFoundException('用户不存在');
    return user;
  }

  async updateMe(userId: number, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: USER_SELECT,
    });
  }

  async getGoals(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { healthGoals: true },
    });
    if (!user) throw new NotFoundException('用户不存在');
    return { goals: user.healthGoals };
  }

  async updateGoals(userId: number, goals: string[]) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { healthGoals: goals },
      select: { healthGoals: true },
    });
    return { goals: user.healthGoals };
  }
}
