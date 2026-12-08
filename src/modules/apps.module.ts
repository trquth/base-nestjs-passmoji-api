import { Module } from '@nestjs/common';
import { AppsController } from '../controllers/apps.controller.js';
import { AppsService } from '../services/apps.service.js';

@Module({
  controllers: [AppsController],
  providers: [AppsService],
})
export class AppsModule {}
