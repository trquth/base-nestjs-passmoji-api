import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SettingsEntity } from '../entities/settings.entity.js';

export type TokenLifetime = '15m' | '1h' | '24h';

/** Global settings. The inactivity sign-out is per admin (see AdminsRepository). */
export interface AppSettings {
  tokenLifetime: TokenLifetime;
  autoBlock: {
    attempts: number;
    window: number;
    block: number;
    escalate: boolean;
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  tokenLifetime: '1h',
  autoBlock: { attempts: 5, window: 15, block: 15, escalate: true },
};

export abstract class SettingsRepository {
  abstract get(): Promise<AppSettings>;
  abstract save(settings: AppSettings): Promise<void>;
}

const ROW_ID = 1;

@Injectable()
export class TypeOrmSettingsRepository extends SettingsRepository {
  constructor(
    @InjectRepository(SettingsEntity) private readonly rows: Repository<SettingsEntity>,
  ) {
    super();
  }
  async get(): Promise<AppSettings> {
    const r = await this.rows.findOneBy({ id: ROW_ID });
    if (!r) return structuredClone(DEFAULT_SETTINGS);
    return {
      tokenLifetime: r.tokenLifetime,
      autoBlock: {
        attempts: r.blockAttempts,
        window: r.blockWindow,
        block: r.blockMinutes,
        escalate: r.blockEscalate,
      },
    };
  }
  async save(s: AppSettings) {
    await this.rows.save({
      id: ROW_ID,
      tokenLifetime: s.tokenLifetime,
      blockAttempts: s.autoBlock.attempts,
      blockWindow: s.autoBlock.window,
      blockMinutes: s.autoBlock.block,
      blockEscalate: s.autoBlock.escalate,
    });
  }
}
