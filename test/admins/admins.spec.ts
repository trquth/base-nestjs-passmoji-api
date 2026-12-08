import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { boot, OWNER, WRONG, type Client } from '../helpers/app.js';

const MAI = '🐢🍋🔔🌈🚲🍇⭐🧊🎈🌽🔑🐱💧🍒🎵🌻⚓🍄🔥🥕';
let c: Client;
let owner: string;
let helper: string;
const segments = (s: string) => Array.from(new Intl.Segmenter().segment(s), (x) => x.segment);

beforeAll(async () => {
  c = await boot();
  owner = await c.signIn();
  await c.addAdmin('mai@example.com', 'admin', MAI);
  helper = await c.signIn('mai@example.com', MAI);
});
afterAll(() => c.app.close());

describe('admin-accounts', () => {
  it('returns the signed-in admin for both roles', async () => {
    expect((await c.call('GET', '/admin/me', undefined, owner)).data).toMatchObject({ name: 'Owner', email: OWNER.email, role: 'owner' });
    const me = await c.call('GET', '/admin/me', undefined, helper);
    expect(me.status).toBe(200);
    expect(me.data).toMatchObject({ email: 'mai@example.com', role: 'admin' });
    expect(Object.keys(me.data).sort()).toEqual(['email', 'id', 'name', 'role']);
  });

  it('lists admins for an owner, marking the caller', async () => {
    const r = await c.call('GET', '/admin/admins', undefined, owner);
    expect(r.status).toBe(200);
    expect(r.data.map((a: any) => [a.email, a.role, a.you])).toEqual([
      [OWNER.email, 'owner', true],
      ['mai@example.com', 'admin', false],
    ]);
    expect(r.data[1].lastSignInAt).toEqual(expect.any(String));
    expect(JSON.stringify(r.data)).not.toMatch(/passcode|Hash/i);
  });

  it('keeps an admin to Users only', async () => {
    for (const [m, p] of [
      ['GET', '/admin/apps'],
      ['GET', '/admin/security/ips'],
      ['GET', '/admin/settings'],
      ['GET', '/admin/admins'],
      ['GET', '/admin/token-log'],
    ] as const) {
      const r = await c.call(m, p, undefined, helper);
      expect([p, r.status, r.body.error?.code]).toEqual([p, 403, 'ADMIN_ROLE_REQUIRED']);
    }
    expect((await c.call('GET', '/admin/users', undefined, helper)).status).toBe(200);
  });

  it('lets an admin manage users and tokens', async () => {
    const app = (await c.call('POST', '/admin/apps', { name: 'PicLingo', redirectUri: 'piclingo://cb', scopes: ['profile'] }, owner)).data;
    const options = await c.call('GET', '/admin/apps/options', undefined, helper);
    expect(options.status).toBe(200);
    expect(options.data).toEqual([{ id: app.id, name: 'PicLingo', letter: 'P' }]);
    const u = await c.call('POST', '/admin/users', { name: 'Linh', email: 'linh@example.com', appIds: [app.id] }, helper);
    expect(u.status).toBe(201);
    const t = await c.call('POST', `/admin/users/${u.data.user.id}/tokens`, {}, helper);
    expect(t.status).toBe(201);
    expect((await c.call('DELETE', `/admin/users/${u.data.user.id}/tokens/active`, undefined, helper)).status).toBe(200);
  });

  it('adds an admin after the owner re-enters their passcode, returning the passcode once', async () => {
    const r = await c.call('POST', '/admin/admins', { name: 'Bao Ngo', email: 'Bao.Ngo@example.com', role: 'admin', ownerPasscode: OWNER.passcode }, owner);
    expect(r.status).toBe(201);
    expect(r.data.admin).toMatchObject({ name: 'Bao Ngo', email: 'bao.ngo@example.com', role: 'admin' });
    const code = segments(r.data.passcode);
    expect(new Set(code).size).toBe(20);
    expect((await c.call('POST', '/auth/admin/signin', { email: 'bao.ngo@example.com', passcode: r.data.passcode })).status).toBe(200);
  });

  it('refuses a wrong owner passcode and counts it against the IP', async () => {
    const r = await c.call('POST', '/admin/admins', { name: 'X', email: 'x@example.com', role: 'admin', ownerPasscode: WRONG }, owner);
    expect(r.status).toBe(401);
    expect(r.body.error).toMatchObject({ code: 'INVALID_CREDENTIALS', attemptsLeft: 4 });
    const ips = (await c.call('GET', '/admin/security/ips', undefined, owner)).data.items;
    expect(ips[0]).toMatchObject({ fails: 1, apps: ['Passmoji Admin'] });
    expect((await c.call('GET', '/admin/admins', undefined, owner)).data.map((a: any) => a.email)).not.toContain('x@example.com');
    await c.signIn(); // a good sign-in clears the count
  });

  it('refuses an email that is already an admin, and invalid input', async () => {
    const dup = await c.call('POST', '/admin/admins', { name: 'Again', email: 'MAI@example.com', role: 'admin', ownerPasscode: OWNER.passcode }, owner);
    expect(dup.status).toBe(422);
    expect(dup.body.error).toMatchObject({ code: 'EMAIL_TAKEN', message: 'An admin with this email already exists.' });
    const bad = await c.call('POST', '/admin/admins', { name: '', email: 'nope', role: 'admin', ownerPasscode: OWNER.passcode }, owner);
    expect(bad.status).toBe(422);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
    expect(bad.body.error.details.map((d: any) => d.issue)).toEqual(expect.arrayContaining(['Enter a name.', 'Enter a valid email address.']));
  });

  it("an admin can't add admins", async () => {
    const r = await c.call('POST', '/admin/admins', { name: 'Y', email: 'y@example.com', role: 'owner', ownerPasscode: MAI }, helper);
    expect(r.status).toBe(403);
  });

  it('refuses to remove yourself or an unknown admin', async () => {
    const me = (await c.call('GET', '/admin/me', undefined, owner)).data;
    const self = await c.call('DELETE', `/admin/admins/${me.id}`, { ownerPasscode: OWNER.passcode }, owner);
    expect(self.status).toBe(422);
    expect(self.body.error).toMatchObject({ code: 'CANNOT_REMOVE_SELF', message: "You can't remove yourself." });
    const unknown = await c.call('DELETE', '/admin/admins/00000000-0000-4000-8000-000000000000', { ownerPasscode: OWNER.passcode }, owner);
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('ADMIN_NOT_FOUND');
  });

  it('removes an admin with the owner passcode and signs them out at once', async () => {
    const list = (await c.call('GET', '/admin/admins', undefined, owner)).data;
    const mai = list.find((a: any) => a.email === 'mai@example.com');
    expect((await c.call('DELETE', `/admin/admins/${mai.id}`, { ownerPasscode: WRONG }, owner)).status).toBe(401);
    await c.signIn();
    expect((await c.call('DELETE', `/admin/admins/${mai.id}`, { ownerPasscode: OWNER.passcode }, owner)).status).toBe(204);
    const after = await c.call('GET', '/admin/users', undefined, helper);
    expect(after.status).toBe(401);
    expect(after.body.error.code).toBe('UNAUTHORIZED');
    expect((await c.call('POST', '/auth/admin/signin', { email: 'mai@example.com', passcode: MAI })).status).toBe(401);
  });
});
