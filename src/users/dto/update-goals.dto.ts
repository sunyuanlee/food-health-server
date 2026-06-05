import { IsArray, IsString } from 'class-validator';

export class UpdateGoalsDto {
  @IsArray()
  @IsString({ each: true })
  goals: string[];
}
