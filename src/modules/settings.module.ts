import { Global, Module } from '@nestjs/common';
import { SettingsController } from '../controllers/settings.controller.js';
import { SettingsService } from '../services/settings.service.js';
import { AdminLoginSessionModule } from './admin-login-session.module.js';

@Global()
@Module({
  imports: [AdminLoginSessionModule],
  controllers: [SettingsController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
