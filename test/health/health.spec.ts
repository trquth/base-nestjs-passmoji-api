import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HealthRepository } from '../../src/repositories/health.repository.js';
import type { MemoryHealthRepository } from '../../src/common/testing/fakes.js';
import { boot, type Client } from '../helpers/app.js';

const version = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;
let c: Client;
beforeAll(async () => { c = await boot(); });
afterAll(() => c.app.close());

describe('api-health', () => {
  it('reports ok, the version and the database, without a token', async () => {
    const r = await c.call('GET', '/health');
    expect(r.status).toBe(200);
    expect(r.data).toEqual({ status: 'ok', version, db: 'up' });
  });

  it('answers 503 when the database is down', async () => {
    const repo = c.app.get(HealthRepository) as MemoryHealthRepository;
    repo.up = false;
    const r = await c.call('GET', '/health');
    repo.up = true;
    expect(r.status).toBe(503);
    expect(r.body.error).toMatchObject({ code: 'SERVICE_UNAVAILABLE', version, db: 'down' });
  });
});
