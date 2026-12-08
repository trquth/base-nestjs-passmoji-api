import { Body, Controller, Delete, Get, HttpCode, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { type AdminContext, CurrentAdmin, Roles } from '../common/auth/decorators.js';
import { AddAdminDto, RemoveAdminDto } from '../dtos/admins.dto.js';
import { AdminsService } from '../services/admins.service.js';

@ApiTags('admin: admins') @ApiBearerAuth() @Roles('owner')
@Controller('admin')
export class AdminsController {
  constructor(private readonly service: AdminsService) {}

  /** The signed-in admin, for the sidebar. Both roles. */
  @Roles('owner', 'admin') @Get('me')
  me(@CurrentAdmin() admin: AdminContext) {
    return this.service.me(admin);
  }

  @Get('admins')
  list(@CurrentAdmin() admin: AdminContext) {
    return this.service.list(admin);
  }

  @Post('admins')
  add(@CurrentAdmin() admin: AdminContext, @Body() dto: AddAdminDto, @Req() req: Request) {
    return this.service.add(admin, dto, req.ip ?? 'unknown');
  }

  @Delete('admins/:id') @HttpCode(204)
  async remove(
    @CurrentAdmin() admin: AdminContext,
    @Param('id') id: string,
    @Body() dto: RemoveAdminDto,
    @Req() req: Request,
  ) {
    await this.service.remove(admin, id, dto.ownerPasscode, req.ip ?? 'unknown');
  }

  @Post('admins/:id/passcode/send') @HttpCode(200)
  send(@Param('id') id: string) {
    return this.service.sendPasscode(id);
  }
}
