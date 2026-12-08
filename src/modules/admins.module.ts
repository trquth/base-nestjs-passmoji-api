import { Module } from '@nestjs/common';
import { AdminsController } from '../controllers/admins.controller.js';
import { AdminsService } from '../services/admins.service.js';
import { IpBlockingModule } from './ip-blocking.module.js';

@Module({
  imports: [IpBlockingModule],
  controllers: [AdminsController],
  providers: [AdminsService],
})
export class AdminsModule {}
