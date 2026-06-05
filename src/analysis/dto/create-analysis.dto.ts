import { IsArray, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateAnalysisDto {
  /** 健康目标列表，multipart 上传时为 JSON 字符串 */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value ? [value] : [];
      }
    }
    return Array.isArray(value) ? value : [];
  })
  goals?: string[];
}
