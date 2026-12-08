import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Client } from '../helpers/app.js';
import { bootApp, createTestSchema, describeDb, schemaExists, type TestSchema } from './support/harness.js';

let schema: TestSchema;
beforeAll(async () => {
  schema = await createTestSchema();
});
afterAll(async () => {
  await schema.drop();
  expect(await schemaExists(schema.name)).toBe(false);
});

describeDb('data-persistence', () => {
  let userId = '';
  let token: string[] = [];

  it('stores everything the admin does', async () => {
    const c: Client = await bootApp(schema);
    const owner = await c.signIn();
    const app = (await c.call('POST', '/admin/apps', { name: 'Lexigram990', redirectUri: 'https://l.example/cb', scopes: ['profile', 'email'] }, owner)).data;
    const u = await c.call('POST', '/admin/users', { name: 'Linh Tran', email: 'Linh@Example.com', appIds: [app.id] }, owner);
    expect(u.status).toBe(201);
    userId = u.data.user.id;
    token = (await c.call('POST', `/admin/users/${userId}/tokens`, {}, owner)).data.token;
    expect((await c.call('PUT', '/admin/settings/tokens', { lifetime: '24h' }, owner)).status).toBe(200);
    expect((await c.call('PUT', '/admin/settings/session', { inactivity: '1h' }, owner)).status).toBe(200);
    expect((await c.call('POST', '/admin/security/ips/trust', { ip: '203.0.113.10', note: 'Office' }, owner)).status).toBe(200);
    await c.app.close();
  });

  it('keeps it all after a restart', async () => {
    const c = await bootApp(schema);
    const owner = await c.signIn();
    const users = (await c.call('GET', '/admin/users', undefined, owner)).data;
    expect(users.items).toMatchObject([{ id: userId, email: 'linh@example.com', state: 'active' }]);
    expect((await c.call('GET', '/admin/settings', undefined, owner)).data).toMatchObject({ tokenLifetime: '24h', sessionInactivity: '1h' });
    expect((await c.call('GET', '/admin/security/ips', undefined, owner)).data.items).toMatchObject([{ ip: '203.0.113.10', state: 'trusted', note: 'Office' }]);
    const clientId = (await c.call('GET', '/admin/apps', undefined, owner)).data[0].clientId;
    const signin = await c.call('POST', '/auth/signin', { clientId, email: 'linh@example.com', passcode: token.join('') });
    expect(signin.status).toBe(200);
    expect(signin.data.user).toEqual({ id: userId, name: 'Linh Tran', email: 'linh@example.com' });
    await c.app.close();
  });

  it('stores tokens as hashes and keeps one live token per user', async () => {
    const c = await bootApp(schema);
    const owner = await c.signIn();
    const replaced = await c.call('POST', `/admin/users/${userId}/tokens`, {}, owner);
    expect(replaced.data.replaced).toBe(true);
    const ds = await schema.open();
    const rows = (await ds.query(`SELECT hash, revoked_at FROM user_tokens WHERE user_id = $1 ORDER BY created_at`, [userId])) as {
      hash: string;
      revoked_at: Date | null;
    }[];
    expect(rows).toHaveLength(2);
    expect(rows.filter((r) => r.revoked_at === null)).toHaveLength(1);
    for (const r of rows) {
      expect(r.hash).toMatch(/^\$2[aby]\$/);
      for (const e of [...token, ...replaced.data.token]) expect(r.hash).not.toContain(e);
    }
    await expect(
      ds.query(`INSERT INTO user_tokens (id, user_id, hash, created_at, expires_at) VALUES (gen_random_uuid(), $1, 'x', now(), now())`, [userId]),
    ).rejects.toThrow(/uq_user_tokens_live/);
    const [{ passcode_hash }] = await ds.query(`SELECT passcode_hash FROM admins LIMIT 1`);
    expect(passcode_hash).toMatch(/^\$2[aby]\$/);
    await ds.destroy();
    await c.app.close();
  });
});
