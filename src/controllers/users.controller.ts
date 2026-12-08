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
import {
  CreateUserDto,
  GenerateTokenDto,
  ListUsersQuery,
  SendTokenDto,
} from '../dtos/users.dto.js';
import { UsersService } from '../services/users.service.js';

@ApiTags('admin: users') @ApiBearerAuth() @Roles('owner', 'admin')
@Controller('admin')
export class UsersController {
  constructor(private readonly service: UsersService) {}

  @Get('users') list(@Query() q: ListUsersQuery) {
    return this.service.list(q);
  }
  @Post('users') create(@Body() dto: CreateUserDto) {
    return this.service.create(dto);
  }
  @Post('users/:id/tokens') generate(
    @Param('id') id: string,
    @Body() dto: GenerateTokenDto,
  ) {
    return this.service.generate(id, dto);
  }
  @Delete('users/:id/tokens/active') @HttpCode(200) revoke(
    @Param('id') id: string,
  ) {
    return this.service.revoke(id);
  }
  @Post('users/:id/tokens/send') @HttpCode(200) send(
    @Param('id') id: string,
    @Body() dto: SendTokenDto,
  ) {
    return this.service.send(id, dto.channel);
  }
  @Roles('owner') @Get('token-log') sentLog() {
    return this.service.sentLog();
  }
}
