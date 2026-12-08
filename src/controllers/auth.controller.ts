import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Public } from '../common/auth/decorators.js';
import { SigninDto } from '../dtos/auth.dto.js';
import { AuthService } from '../services/auth.service.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Public() @Post('signin') @HttpCode(200)
  signIn(@Body() dto: SigninDto, @Req() req: Request) {
    return this.service.signIn(dto.clientId, dto.email, dto.passcode, req.ip ?? 'unknown');
  }
}
