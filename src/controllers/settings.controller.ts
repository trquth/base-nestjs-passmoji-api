import { Body, Controller, Get, HttpCode, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { type AdminContext, CurrentAdmin, Roles } from '../common/auth/decorators.js';
import {
  AutoBlockDto,
  RotatePasscodeDto,
  SessionSettingsDto,
  TokenSettingsDto,
} from '../dtos/settings.dto.js';
import { AdminLoginSessionService } from '../services/admin-login-session.service.js';
import { SettingsService } from '../services/settings.service.js';

@ApiTags('admin: settings') @ApiBearerAuth() @Roles('owner')
@Controller('admin/settings')
export class SettingsController {
  constructor(
    private readonly settings: SettingsService,
    private readonly session: AdminLoginSessionService,
  ) {}

  @Get() get(@CurrentAdmin() admin: AdminContext) {
    return this.settings.get(admin.id);
  }
  @Put('tokens') tokens(@Body() dto: TokenSettingsDto) {
    return this.settings.saveTokens(dto);
  }
  @Put('auto-block') autoBlock(@Body() dto: AutoBlockDto) {
    return this.settings.saveAutoBlock(dto);
  }
  /** The calling admin's own inactivity sign-out. */
  @Put('session') saveSession(@CurrentAdmin() admin: AdminContext, @Body() dto: SessionSettingsDto) {
    return this.settings.saveSession(admin.id, dto);
  }

  /** A new passcode for the calling admin, returned once. Their other devices are signed out; this one stays. */
  @Post('admin-passcode') @HttpCode(200)
  rotate(@Body() _dto: RotatePasscodeDto, @CurrentAdmin() admin: AdminContext) {
    return this.session.rotatePasscode(admin.id, admin.sessionId);
  }
}
