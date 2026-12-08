import { Injectable } from '@nestjs/common';
import { ErrorCode, err } from '../common/http/error-code.js';
import { VERSION } from '../common/version.js';
import { HealthRepository } from '../repositories/health.repository.js';

@Injectable()
export class HealthService {
  constructor(private readonly health: HealthRepository) {}

  async check() {
    if (!(await this.health.ping()))
      throw err(503, ErrorCode.SERVICE_UNAVAILABLE, 'The database is not answering.', {
        version: VERSION,
        db: 'down',
      });
    return { status: 'ok' as const, version: VERSION, db: 'up' as const };
  }
}
