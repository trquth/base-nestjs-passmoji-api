import { Module } from '@nestjs/common';
import { AdminLoginSessionController } from '../controllers/admin-login-session.controller.js';
import { AdminLoginSessionService } from '../services/admin-login-session.service.js';
import { IpBlockingModule } from './ip-blocking.module.js';

@Module({
  imports: [IpBlockingModule],
  controllers: [AdminLoginSessionController],
  providers: [AdminLoginSessionService],
  exports: [AdminLoginSessionService],
})
export class AdminLoginSessionModule {}
