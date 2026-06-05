import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { runMockAnalysis } from './ai/mock-analyzer';

@Injectable()
export class AnalysisService {
  constructor(private readonly prisma: PrismaService) {}

  // ── 扫描识别 ───────────────────────────────────────────────────────────

  async scan(userId: number, imageUrl: string | null, goals: string[]) {
    const result = runMockAnalysis();

    const record = await this.prisma.foodAnalysis.create({
      data: {
        userId,
        productName: result.productName,
        brand: result.brand,
        spec: result.spec,
        imageUrl,
        rawText: result.rawText,
        score: result.score,
        scoreLevel: result.scoreLevel,
        tags: result.tags,
        additiveCount: result.additiveCount,
        ingredients: result.ingredients as any,
        goalFits: result.goalFits as any,
      },
    });

    return this._format(record);
  }

  // ── 历史列表 ───────────────────────────────────────────────────────────

  async getHistory(userId: number, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [total, records] = await Promise.all([
      this.prisma.foodAnalysis.count({ where: { userId } }),
      this.prisma.foodAnalysis.findMany({
        where: { userId },
        orderBy: { analyzedAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      total,
      page,
      limit,
      items: records.map((r) => this._format(r)),
    };
  }

  // ── 单条详情 ───────────────────────────────────────────────────────────

  async getOne(userId: number, id: string) {
    const record = await this.prisma.foodAnalysis.findUnique({
      where: { id },
    });
    if (!record) throw new NotFoundException('记录不存在');
    if (record.userId !== userId) throw new ForbiddenException();
    return this._format(record);
  }

  // ── 删除记录 ───────────────────────────────────────────────────────────

  async deleteOne(userId: number, id: string) {
    const record = await this.prisma.foodAnalysis.findUnique({
      where: { id },
    });
    if (!record) throw new NotFoundException('记录不存在');
    if (record.userId !== userId) throw new ForbiddenException();
    await this.prisma.foodAnalysis.delete({ where: { id } });
    return { id };
  }

  // ── 本周统计 ───────────────────────────────────────────────────────────

  async getWeeklyStats(userId: number) {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const records = await this.prisma.foodAnalysis.findMany({
      where: {
        userId,
        analyzedAt: { gte: sevenDaysAgo, lte: today },
      },
      select: { analyzedAt: true },
    });

    // 按日期分组统计
    const countByDate: Record<string, number> = {};
    records.forEach((r) => {
      const key = r.analyzedAt.toISOString().split('T')[0];
      countByDate[key] = (countByDate[key] ?? 0) + 1;
    });

    // 生成近 7 天的完整数组（没有记录的日期补 0）
    const days: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().split('T')[0];
      days.push({ date: key, count: countByDate[key] ?? 0 });
    }

    const total = days.reduce((s, d) => s + d.count, 0);
    return { days, total };
  }

  // ── 私有：统一格式化输出，避免暴露 userId ─────────────────────────────

  private _format(record: any) {
    const { userId: _userId, ...rest } = record;
    return rest;
  }
}
