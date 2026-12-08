import { Module } from '@nestjs/common';
import { AuthController } from '../controllers/auth.controller.js';
import { AuthService } from '../services/auth.service.js';
import { IpBlockingModule } from './ip-blocking.module.js';

@Module({
  imports: [IpBlockingModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
