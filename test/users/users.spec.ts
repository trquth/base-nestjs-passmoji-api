import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { verifySecret } from '../../src/common/auth/hash.js';
import { UsersRepository } from '../../src/repositories/users.repository.js';
import { MailService } from '../../src/services/mail.service.js';
import { UsersService } from '../../src/services/users.service.js';
import { boot, type Client } from '../helpers/app.js';

let c: Client;
let token: string;
let appId: string;
const mk = (over: object = {}) => ({ name: 'Linh Tran', email: 'linh.tran@example.com', appIds: [appId], ...over });

beforeAll(async () => {
  c = await boot();
  token = await c.signIn();
  appId = (await c.call('POST', '/admin/apps', { name: 'PicLingo', redirectUri: 'https://p.example/cb', scopes: ['profile'] }, token)).data.id;
});
afterAll(() => c.app.close());

describe('user-management', () => {
  it('creates a user with token state none', async () => {
    const r = await c.call('POST', '/admin/users', mk(), token);
    expect(r.status).toBe(201);
    expect(r.data.user).toMatchObject({ name: 'Linh Tran', state: 'none', expiresAt: null, soon: false });
    expect(r.data.token).toBeUndefined();
  });

  it.each([
    [{ name: '' }, 'Enter a name.'],
    [{ email: 'bao.ngo@example' }, 'Enter a valid email address.'],
    [{ email: 'LINH.TRAN@example.com' }, 'A user with this email already exists.'],
    [{ appIds: [] }, 'Pick at least one app.'],
  ])('rejects %j', async (over, message) => {
    const r = await c.call('POST', '/admin/users', mk(over), token);
    expect(r.status).toBe(422);
    expect(r.body.error.message).toBe(message);
  });

  it('rejects an app that does not exist', async () => {
    const r = await c.call('POST', '/admin/users', mk({ email: 'x@example.com', appIds: ['00000000-0000-4000-8000-000000000000'] }), token);
    expect(r.status).toBe(422);
  });

  it('generates and sends a token on create', async () => {
    const r = await c.call('POST', '/admin/users', mk({ name: 'An Pham', email: 'an@example.com', sendToken: true }), token);
    expect(r.data.token).toHaveLength(20);
    expect(r.data.user.state).toBe('active');
    const mail = c.app.get(MailService).outbox.find((m) => m.to === 'an@example.com');
    expect(mail?.text).toContain(r.data.token.join(' '));
  });

  it('generates a token once, with the default 1 hour, stored hashed', async () => {
    const [u] = (await c.call('GET', '/admin/users?q=linh', undefined, token)).data.items;
    const r = await c.call('POST', `/admin/users/${u.id}/tokens`, {}, token);
    expect(r.status).toBe(201);
    expect(r.data).toMatchObject({ replaced: false });
    expect(new Set(r.data.token).size).toBe(20);
    const mins = (Date.parse(r.data.expiresAt) - Date.now()) / 60_000;
    expect(mins).toBeGreaterThan(59);
    expect(mins).toBeLessThanOrEqual(60);
    const stored = await c.app.get(UsersRepository).find(u.id);
    expect(stored!.token!.hash).not.toContain(r.data.token[0]);
    expect(await verifySecret(r.data.token.join(''), stored!.token!.hash)).toBe(true);
  });

  it('a new token replaces the active one', async () => {
    const [u] = (await c.call('GET', '/admin/users?q=linh', undefined, token)).data.items;
    const before = (await c.app.get(UsersRepository).find(u.id))!.token!.hash;
    const r = await c.call('POST', `/admin/users/${u.id}/tokens`, { expiresIn: '15m' }, token);
    expect(r.data.replaced).toBe(true);
    const after = (await c.app.get(UsersRepository).find(u.id))!.token!.hash;
    expect(after).not.toBe(before);
    expect((Date.parse(r.data.expiresAt) - Date.now()) / 60_000).toBeLessThanOrEqual(15);
  });

  it('rejects an unknown expiry and an unknown user', async () => {
    const [u] = (await c.call('GET', '/admin/users?q=linh', undefined, token)).data.items;
    expect((await c.call('POST', `/admin/users/${u.id}/tokens`, { expiresIn: '2h' }, token)).status).toBe(422);
    expect((await c.call('POST', '/admin/users/nope/tokens', {}, token)).status).toBe(404);
  });

  it('sends the generated token, logging only 3 emojis, and only once', async () => {
    const [u] = (await c.call('GET', '/admin/users?q=linh', undefined, token)).data.items;
    const s = await c.call('POST', `/admin/users/${u.id}/tokens/send`, { channel: 'inapp' }, token);
    expect(s.status).toBe(200);
    expect(s.data.message).toBe('Token sent to linh.tran@example.com.');
    const log = (await c.call('GET', '/admin/token-log', undefined, token)).data;
    expect(log[0]).toMatchObject({ email: 'linh.tran@example.com', channel: 'inapp' });
    expect(Array.from(new Intl.Segmenter().segment(log[0].masked.replace(' •••', '')))).toHaveLength(3);
    expect((await c.call('POST', `/admin/users/${u.id}/tokens/send`, { channel: 'email' }, token)).status).toBe(409);
  });

  it('answers 409 when there is nothing to send', async () => {
    const r = await c.call('POST', '/admin/users', mk({ name: 'Hoa Le', email: 'hoa@example.com' }), token);
    expect((await c.call('POST', `/admin/users/${r.data.user.id}/tokens/send`, { channel: 'email' }, token)).status).toBe(409);
  });

  it('revokes the active token', async () => {
    const [u] = (await c.call('GET', '/admin/users?q=An%20Pham', undefined, token)).data.items;
    const r = await c.call('DELETE', `/admin/users/${u.id}/tokens/active`, undefined, token);
    expect(r.data.message).toBe('Token for An Pham revoked.');
    expect((await c.call('GET', '/admin/users?q=An%20Pham', undefined, token)).data.items[0].state).toBe('revoked');
    expect((await c.call('DELETE', `/admin/users/${u.id}/tokens/active`, undefined, token)).status).toBe(409);
  });

  it('searches by name or email, filters, and counts', async () => {
    expect((await c.call('GET', '/admin/users?q=Thanh%20Bui', undefined, token)).data.items).toEqual([]);
    const all = (await c.call('GET', '/admin/users', undefined, token)).data;
    expect(all.counts).toEqual({ all: 3, active: 1, revoked: 1, none: 1 });
    expect((await c.call('GET', '/admin/users?filter=revoked', undefined, token)).data.items.map((i: any) => i.name)).toEqual(['An Pham']);
    expect((await c.call('GET', '/admin/users?filter=bogus', undefined, token)).status).toBe(422);
  });

  it('shows expired and soon from the time left', async () => {
    const users = c.app.get(UsersService);
    const [u] = (await c.call('GET', '/admin/users?q=linh', undefined, token)).data.items;
    const g = await users.generate(u.id, { expiresIn: '15m' });
    const at = Date.parse(g.expiresAt);
    const soon = (await users.list({ q: 'linh' }, at - 8 * 60_000)).items[0];
    expect(soon).toMatchObject({ state: 'active', soon: true });
    const expired = (await users.list({ q: 'linh' }, at + 1)).items[0];
    expect(expired.state).toBe('expired');
    expect((await users.list({ filter: 'none' }, at + 1)).items.map((i) => i.name)).toContain('Linh Tran');
  });
});
