import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Query,
  Body,
  Request,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AnalysisService } from './analysis.service';
import { CreateAnalysisDto } from './dto/create-analysis.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('analysis')
@UseGuards(JwtAuthGuard)
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  /**
   * POST /analysis/scan
   * multipart/form-data: image (file, optional), goals (JSON string, optional)
   */
  @Post('scan')
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage() }))
  scan(
    @Request() req: { user: { userId: number } },
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: CreateAnalysisDto,
  ) {
    // imageUrl 暂为 null，接入 OSS 后替换
    const imageUrl = file ? null : null;
    return this.analysisService.scan(
      req.user.userId,
      imageUrl,
      dto.goals ?? [],
    );
  }

  /**
   * GET /analysis/history?page=1&limit=20
   */
  @Get('history')
  getHistory(
    @Request() req: { user: { userId: number } },
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.analysisService.getHistory(
      req.user.userId,
      page,
      Math.min(limit, 100),
    );
  }

  /**
   * GET /analysis/stats/weekly
   */
  @Get('stats/weekly')
  getWeeklyStats(@Request() req: { user: { userId: number } }) {
    return this.analysisService.getWeeklyStats(req.user.userId);
  }

  /**
   * GET /analysis/history/:id
   */
  @Get('history/:id')
  getOne(
    @Request() req: { user: { userId: number } },
    @Param('id') id: string,
  ) {
    return this.analysisService.getOne(req.user.userId, id);
  }

  /**
   * DELETE /analysis/history/:id
   */
  @Delete('history/:id')
  deleteOne(
    @Request() req: { user: { userId: number } },
    @Param('id') id: string,
  ) {
    return this.analysisService.deleteOne(req.user.userId, id);
  }
}
