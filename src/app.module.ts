import 'dotenv/config';
import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AnalysisModule } from './analysis/analysis.module';

@Module({
  imports: [PrismaModule, AuthModule, UsersModule, AnalysisModule],
})
export class AppModule {}
