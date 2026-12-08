import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { type AdminContext, CurrentAdmin, Public, Roles } from '../common/auth/decorators.js';
import { AdminSigninDto } from '../dtos/admin-login.dto.js';
import { AdminLoginSessionService } from '../services/admin-login-session.service.js';

@ApiTags('admin: session')
@Controller('auth')
export class AdminLoginSessionController {
  constructor(private readonly service: AdminLoginSessionService) {}

  @Public() @Post('admin/signin') @HttpCode(200)
  signIn(@Body() dto: AdminSigninDto, @Req() req: Request) {
    return this.service.signIn(dto.email, dto.passcode, req.ip ?? 'unknown');
  }

  @ApiBearerAuth() @Roles('owner', 'admin') @Post('signout') @HttpCode(204)
  async signOut(@CurrentAdmin() admin: AdminContext) {
    await this.service.signOut(admin.sessionId);
  }
}
