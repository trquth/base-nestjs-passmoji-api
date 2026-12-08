import { afterAll, beforeAll, expect, it } from 'vitest';
import { OWNER, WRONG, type Client } from '../helpers/app.js';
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

describeDb('api on Postgres', () => {
  it('health reports the database up', async () => {
    expect((await c.call('GET', '/health')).data).toMatchObject({ status: 'ok', db: 'up' });
  });

  it('admin accounts: add, roles, remove', async () => {
    const add = await c.call('POST', '/admin/admins', { name: 'Mai Do', email: 'Mai.Do@example.com', role: 'admin', ownerPasscode: OWNER.passcode }, owner);
    expect(add.status).toBe(201);
    const dup = await c.call('POST', '/admin/admins', { name: 'Again', email: 'mai.do@example.com', role: 'admin', ownerPasscode: OWNER.passcode }, owner);
    expect(dup.body.error.code).toBe('EMAIL_TAKEN');
    const mai = await c.signIn('mai.do@example.com', add.data.passcode);
    expect((await c.call('GET', '/admin/apps', undefined, mai)).status).toBe(403);
    expect((await c.call('GET', '/admin/users', undefined, mai)).status).toBe(200);
    const list = (await c.call('GET', '/admin/admins', undefined, owner)).data;
    expect(list.find((a: any) => a.email === 'mai.do@example.com').lastSignInAt).toEqual(expect.any(String));
    expect((await c.call('DELETE', '/admin/admins/not-a-uuid', { ownerPasscode: OWNER.passcode }, owner)).status).toBe(404);
    expect((await c.call('DELETE', `/admin/admins/${add.data.admin.id}`, { ownerPasscode: OWNER.passcode }, owner)).status).toBe(204);
    expect((await c.call('GET', '/admin/users', undefined, mai)).status).toBe(401);
  });

  it('apps: add, duplicate name, rotate, disable, remove', async () => {
    const app = await c.call('POST', '/admin/apps', { name: 'Dicto.', platform: 'macOS app', redirectUri: 'dicto://cb', scopes: ['profile'] }, owner);
    expect(app.status).toBe(201);
    expect((await c.call('POST', '/admin/apps', { name: 'DICTO.', redirectUri: 'dicto://cb', scopes: ['profile'] }, owner)).body.error.message).toBe(
      'An app with this name already exists.',
    );
    expect((await c.call('POST', `/admin/apps/${app.data.id}/secret`, undefined, owner)).data.secret).toMatch(/^pm_sk_/);
    expect((await c.call('PATCH', `/admin/apps/${app.data.id}`, { enabled: false }, owner)).data.enabled).toBe(false);
    expect((await c.call('PATCH', '/admin/apps/nope', { enabled: false }, owner)).status).toBe(404);
    expect((await c.call('DELETE', `/admin/apps/${app.data.id}`, undefined, owner)).status).toBe(204);
  });

  it('users, sign-in by email and IP blocking', async () => {
    const app = (await c.call('POST', '/admin/apps', { name: 'PicLingo', redirectUri: 'piclingo://cb', scopes: ['profile'] }, owner)).data;
    const u = await c.call('POST', '/admin/users', { name: 'An Pham', email: 'an@example.com', appIds: [app.id], sendToken: true }, owner);
    const code = u.data.token.join('');
    const signin = (email: string, passcode: string) => c.call('POST', '/auth/signin', { clientId: app.clientId, email, passcode });
    expect((await signin('an@example.com', code)).status).toBe(200);
    expect((await c.call('GET', '/admin/token-log', undefined, owner)).data[0]).toMatchObject({ email: 'an@example.com', channel: 'email' });
    let last;
    for (let i = 0; i < 5; i++) last = await signin('an@example.com', WRONG);
    expect(last!.status).toBe(429);
    const ips = (await c.call('GET', '/admin/security/ips?filter=blocked', undefined, owner)).data;
    expect(ips.items[0]).toMatchObject({ state: 'temp', apps: ['PicLingo'] });
    expect((await c.call('DELETE', `/admin/security/ips/${encodeURIComponent(ips.items[0].ip)}/block`, undefined, owner)).status).toBe(200);
    expect((await signin('an@example.com', code)).status).toBe(200);
    expect((await c.call('DELETE', `/admin/users/${u.data.user.id}/tokens/active`, undefined, owner)).status).toBe(200);
    expect((await signin('an@example.com', code)).status).toBe(401);
  });
});
