import {
  Controller,
  Get,
  Patch,
  Put,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateGoalsDto } from './dto/update-goals.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** GET /users/me */
  @Get('me')
  getMe(@Request() req: { user: { userId: number } }) {
    return this.usersService.getMe(req.user.userId);
  }

  /** PATCH /users/me */
  @Patch('me')
  updateMe(
    @Request() req: { user: { userId: number } },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateMe(req.user.userId, dto);
  }

  /** GET /users/me/goals */
  @Get('me/goals')
  getGoals(@Request() req: { user: { userId: number } }) {
    return this.usersService.getGoals(req.user.userId);
  }

  /** PUT /users/me/goals */
  @Put('me/goals')
  updateGoals(
    @Request() req: { user: { userId: number } },
    @Body() dto: UpdateGoalsDto,
  ) {
    return this.usersService.updateGoals(req.user.userId, dto.goals);
  }
}
