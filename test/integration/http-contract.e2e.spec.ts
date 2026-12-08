import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Client } from '../helpers/app.js';
import { bootApp, createTestSchema, describeDb, type TestSchema } from './support/harness.js';

let schema: TestSchema;
let c: Client;
let owner: string;
beforeAll(async () => {
  schema = await createTestSchema();
  c = await bootApp(schema);
  owner = await c.signIn();
});
afterAll(async () => {
  await c.app.close();
  await schema.drop();
});

/** Every route answers in the envelope. */
describeDb('http-contract on Postgres', () => {
  it.each([
    ['GET', '/admin/me'],
    ['GET', '/admin/admins'],
    ['GET', '/admin/users'],
    ['GET', '/admin/apps'],
    ['GET', '/admin/apps/options'],
    ['GET', '/admin/security/ips'],
    ['GET', '/admin/settings'],
    ['GET', '/admin/token-log'],
    ['GET', '/health'],
  ])('%s %s', async (method, path) => {
    const r = await c.call(method, path, undefined, owner);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ success: true, message: expect.any(String), timestamp: expect.any(String) });
    expect(r.body).toHaveProperty('data');
  });

  it('unknown route and a non-UUID id answer 404 in the failure envelope', async () => {
    for (const r of [await c.call('GET', '/nope', undefined, owner), await c.call('POST', '/admin/users/123/tokens', {}, owner)]) {
      expect(r.status).toBe(404);
      expect(r.body).toMatchObject({ success: false, error: { code: 'NOT_FOUND' } });
    }
  });
});
