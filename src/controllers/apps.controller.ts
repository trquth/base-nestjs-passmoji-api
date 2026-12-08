import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/auth/decorators.js';
import { CreateAppDto, UpdateAppDto } from '../dtos/apps.dto.js';
import { AppsService } from '../services/apps.service.js';

@ApiTags('admin: apps') @ApiBearerAuth() @Roles('owner')
@Controller('admin/apps')
export class AppsController {
  constructor(private readonly service: AppsService) {}

  /** App names for assigning apps to a user. Both roles. */
  @Roles('owner', 'admin') @Get('options') options() {
    return this.service.options();
  }
  @Get() list() {
    return this.service.list();
  }
  @Post() create(@Body() dto: CreateAppDto) {
    return this.service.create(dto);
  }
  @Post(':id/secret') @HttpCode(200) rotate(@Param('id') id: string) {
    return this.service.rotateSecret(id);
  }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateAppDto) {
    return this.service.setEnabled(id, dto.enabled);
  }
  @Delete(':id') @HttpCode(204) async remove(@Param('id') id: string) {
    await this.service.remove(id);
  }
}
