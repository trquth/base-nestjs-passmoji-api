import { Injectable } from '@nestjs/common';
import { SettingsService } from './settings.service.js';

export interface AutoBlockRuleValues {
  attempts: number;
  windowMinutes: number;
  blockMinutes: number;
  escalate: boolean;
}

/** The auto-block rules the admin has saved in settings (defaults 5 / 15 / 15, escalate on). */
@Injectable()
export class AutoBlockRules {
  constructor(private readonly settings: SettingsService) {}

  async current(): Promise<AutoBlockRuleValues> {
    const r = await this.settings.autoBlock();
    return {
      attempts: r.attempts,
      windowMinutes: r.window,
      blockMinutes: r.block,
      escalate: r.escalate,
    };
  }
}
