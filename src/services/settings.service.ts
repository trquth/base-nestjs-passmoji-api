import { Injectable } from '@nestjs/common';
import { AutoBlockDto, SessionSettingsDto, TokenSettingsDto } from '../dtos/settings.dto.js';
import { AdminsRepository, DEFAULT_INACTIVITY } from '../repositories/admins.repository.js';
import { SettingsRepository, TokenLifetime } from '../repositories/settings.repository.js';

const MIN = 60_000;
export const LIFETIME_MS: Record<TokenLifetime, number> = {
  '15m': 15 * MIN,
  '1h': 60 * MIN,
  '24h': 24 * 60 * MIN,
};

@Injectable()
export class SettingsService {
  constructor(
    private readonly repo: SettingsRepository,
    private readonly admins: AdminsRepository,
  ) {}

  /** Global settings, plus the calling admin's own inactivity sign-out. */
  async get(adminId: string) {
    const s = await this.repo.get();
    const admin = await this.admins.findById(adminId);
    return { ...s, sessionInactivity: admin?.inactivity ?? DEFAULT_INACTIVITY };
  }

  async tokenLifetime(): Promise<TokenLifetime> {
    return (await this.repo.get()).tokenLifetime;
  }
  async autoBlock() {
    return (await this.repo.get()).autoBlock;
  }

  /** Applies to tokens generated afterwards; existing tokens keep their expiry. */
  async saveTokens(dto: TokenSettingsDto) {
    const s = await this.repo.get();
    s.tokenLifetime = dto.lifetime;
    await this.repo.save(s);
    return { message: 'Token settings saved.', tokenLifetime: s.tokenLifetime };
  }

  async saveAutoBlock(dto: AutoBlockDto) {
    const s = await this.repo.get();
    s.autoBlock = {
      attempts: dto.attempts,
      window: dto.window,
      block: dto.block,
      escalate: dto.escalate,
    };
    await this.repo.save(s);
    return { message: 'Auto-block rules saved.', autoBlock: s.autoBlock };
  }

  /** Only the calling admin's own sessions are affected. */
  async saveSession(adminId: string, dto: SessionSettingsDto) {
    await this.admins.setInactivity(adminId, dto.inactivity);
    return {
      message: 'Admin account settings saved.',
      sessionInactivity: dto.inactivity,
    };
  }
}
