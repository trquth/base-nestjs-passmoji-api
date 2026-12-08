import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/auth/decorators.js';
import { ListIpsQuery, TrustIpDto } from '../dtos/ip-blocking.dto.js';
import { IpBlockingService } from '../services/ip-blocking.service.js';

@ApiTags('admin: security') @ApiBearerAuth() @Roles('owner')
@Controller('admin/security/ips')
export class IpBlockingController {
  constructor(private readonly service: IpBlockingService) {}

  @Get() list(@Query() q: ListIpsQuery) {
    return this.service.list(q.filter ?? 'all');
  }
  @Post('trust') @HttpCode(200) trust(@Body() dto: TrustIpDto) {
    return this.service.trust(dto.ip, dto.note);
  }
  @Delete(':ip/trust') @HttpCode(204) async removeTrust(
    @Param('ip') ip: string,
  ) {
    await this.service.removeTrust(ip);
  }
  @Post(':ip/block') @HttpCode(200) block(@Param('ip') ip: string) {
    return this.service.blockPermanently(ip);
  }
  @Delete(':ip/block') @HttpCode(200) unblock(@Param('ip') ip: string) {
    return this.service.unblock(ip);
  }
}
