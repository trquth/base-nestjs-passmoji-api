import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { UsersRepository } from '../../src/repositories/users.repository.js';
import { boot, WRONG, type Client } from '../helpers/app.js';

const MISMATCH = "That email and passcode don't match, or the passcode has expired.";

let c: Client;
let admin: string;
let app: { id: string; clientId: string };
let other: { id: string; clientId: string };
let linh: { id: string; code: string };
let an: { id: string; code: string };
const signin = (clientId: string, email: string, passcode: string) =>
  c.call('POST', '/auth/signin', { clientId, email, passcode });

beforeAll(async () => {
  c = await boot();
  admin = await c.signIn();
  app = (await c.call('POST', '/admin/apps', { name: 'Lexigram990', redirectUri: 'https://lexigram.example/auth/callback', scopes: ['profile'] }, admin)).data;
  other = (await c.call('POST', '/admin/apps', { name: 'Dicto.', redirectUri: 'dicto://auth/callback', scopes: ['profile', 'email'] }, admin)).data;
  const u = await c.call('POST', '/admin/users', { name: 'Linh Tran', email: 'linh@example.com', appIds: [app.id], sendToken: true }, admin);
  linh = { id: u.data.user.id, code: u.data.token.join('') };
  const a = await c.call('POST', '/admin/users', { name: 'An Pham', email: 'an@example.com', appIds: [app.id], sendToken: true }, admin);
  an = { id: a.data.user.id, code: a.data.token.join('') };
});
afterAll(() => c.app.close());

describe('auth', () => {
  it('signs in with email and passcode and returns the redirect', async () => {
    const r = await signin(app.clientId, 'LINH@example.com', linh.code);
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ redirectUri: 'https://lexigram.example/auth/callback', message: 'Taking you back to Lexigram990…' });
    expect(r.data.user).toEqual({ id: linh.id, name: 'Linh Tran' }); // profile scope only, no email
  });

  it('strips whitespace from a pasted passcode', async () => {
    const spaced = Array.from(new Intl.Segmenter().segment(linh.code), (s) => s.segment).join(' \n');
    expect((await signin(app.clientId, 'linh@example.com', spaced)).status).toBe(200);
  });

  it('answers a wrong passcode with 401 and attempts left', async () => {
    const r = await signin(app.clientId, 'linh@example.com', WRONG);
    expect(r.status).toBe(401);
    expect(r.body.error).toMatchObject({ code: 'INVALID_CREDENTIALS', message: MISMATCH });
    expect(r.body.error.attemptsLeft).toBe(4);
  });

  it('a good sign-in resets the failure count', async () => {
    await signin(app.clientId, 'linh@example.com', linh.code);
    expect((await signin(app.clientId, 'linh@example.com', WRONG)).body.error.attemptsLeft).toBe(4);
    await signin(app.clientId, 'linh@example.com', linh.code);
  });

  it('answers an unknown email exactly like a wrong passcode', async () => {
    const r = await signin(app.clientId, 'nobody@example.com', linh.code);
    expect(r.status).toBe(401);
    expect(r.body.error).toMatchObject({ code: 'INVALID_CREDENTIALS', message: MISMATCH, attemptsLeft: 4 });
    await signin(app.clientId, 'linh@example.com', linh.code);
  });

  it("refuses another user's token with this email", async () => {
    const r = await signin(app.clientId, 'linh@example.com', an.code);
    expect(r.status).toBe(401);
    expect(r.body.error.message).toBe(MISMATCH);
    expect((await signin(app.clientId, 'an@example.com', an.code)).status).toBe(200);
  });

  it('treats a user who is not assigned to the app as a wrong passcode', async () => {
    const r = await signin(other.clientId, 'linh@example.com', linh.code);
    expect(r.status).toBe(401);
    expect(r.body.error.message).toBe(MISMATCH);
    await signin(app.clientId, 'linh@example.com', linh.code);
  });

  it('rejects an email that is not a full address without counting an attempt', async () => {
    const r = await signin(app.clientId, 'linh@example', linh.code);
    expect(r.status).toBe(422);
    expect(r.body.error).toMatchObject({ code: 'VALIDATION_ERROR', message: 'Enter a full email address, like name@example.com.' });
    expect((await signin(app.clientId, 'linh@example.com', WRONG)).body.error.attemptsLeft).toBe(4);
    await signin(app.clientId, 'linh@example.com', linh.code);
  });

  it('refuses an expired and a revoked token', async () => {
    const repo = c.app.get(UsersRepository);
    const stored = (await repo.find(linh.id))!;
    await repo.save({ ...stored, token: { ...stored.token!, expiresAt: Date.now() - 1 } });
    expect((await signin(app.clientId, 'linh@example.com', linh.code)).status).toBe(401);
    await repo.save({ ...stored, token: { ...stored.token!, expiresAt: Date.now() + 60_000 } });
    expect((await signin(app.clientId, 'linh@example.com', linh.code)).status).toBe(200);
    await c.call('DELETE', `/admin/users/${linh.id}/tokens/active`, undefined, admin);
    expect((await signin(app.clientId, 'linh@example.com', linh.code)).status).toBe(401);
    await signin(app.clientId, 'an@example.com', an.code);
  });

  it('refuses a replaced token', async () => {
    const g = await c.call('POST', `/admin/users/${linh.id}/tokens`, {}, admin);
    const fresh = g.data.token.join('');
    const again = await c.call('POST', `/admin/users/${linh.id}/tokens`, {}, admin);
    expect((await signin(app.clientId, 'linh@example.com', fresh)).status).toBe(401);
    expect((await signin(app.clientId, 'linh@example.com', again.data.token.join(''))).status).toBe(200);
  });

  it('returns 403 for a turned-off app without checking the passcode', async () => {
    await c.call('PATCH', `/admin/apps/${app.id}`, { enabled: false }, admin);
    const r = await signin(app.clientId, 'linh@example.com', WRONG);
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe('FORBIDDEN');
    // the refused call was not counted
    await c.call('PATCH', `/admin/apps/${app.id}`, { enabled: true }, admin);
    expect((await signin(app.clientId, 'linh@example.com', WRONG)).body.error.attemptsLeft).toBe(4);
  });

  it('answers 404 for an unknown client ID', async () => {
    expect((await signin('pm_nope_000000', 'linh@example.com', linh.code)).status).toBe(404);
  });

  it('pauses the IP after 5 wrong passcodes, even for the right one', async () => {
    let last;
    for (let i = 0; i < 5; i++) last = await signin(app.clientId, 'linh@example.com', WRONG);
    expect(last!.status).toBe(429);
    expect(last!.body.error).toMatchObject({ code: 'TOO_MANY_ATTEMPTS', message: 'Sign-in is paused for a while.' });
    expect(last!.body.error.retryAfterSeconds).toBeGreaterThan(0);
    expect(last!.headers.get('retry-after')).toBe(String(last!.body.error.retryAfterSeconds));
    const g = (await c.call('GET', '/admin/security/ips?filter=blocked', undefined, admin)).data.items;
    expect(g).toHaveLength(1);
    expect((await signin(app.clientId, 'an@example.com', an.code)).status).toBe(429);
  });

  it('never blocks a trusted IP', async () => {
    const ip = (await c.call('GET', '/admin/security/ips', undefined, admin)).data.items[0].ip;
    await c.call('DELETE', `/admin/security/ips/${encodeURIComponent(ip)}/block`, undefined, admin);
    await c.call('POST', '/admin/security/ips/trust', { ip, note: 'Office' }, admin);
    for (let i = 0; i < 10; i++) expect((await signin(app.clientId, 'linh@example.com', WRONG)).status).toBe(401);
  });
});
