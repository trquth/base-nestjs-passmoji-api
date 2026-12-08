import { Module } from '@nestjs/common';
import { IpBlockingController } from '../controllers/ip-blocking.controller.js';
import { AutoBlockRules } from '../services/auto-block-rules.js';
import { IpBlockingService } from '../services/ip-blocking.service.js';

@Module({
  controllers: [IpBlockingController],
  providers: [IpBlockingService, AutoBlockRules],
  exports: [IpBlockingService],
})
export class IpBlockingModule {}
