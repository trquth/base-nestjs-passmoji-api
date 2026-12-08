import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AdminsRepository } from '../../src/repositories/admins.repository.js';
import { boot, OWNER, WRONG, type Client } from '../helpers/app.js';

const MISMATCH = "That email and passcode don't match, or the passcode has expired.";
let c: Client;
beforeAll(async () => {
  c = await boot();
  await c.addAdmin('mai@example.com', 'admin', '🐢🍋🔔🌈🚲🍇⭐🧊🎈🌽🔑🐱💧🍒🎵🌻⚓🍄🔥🥕');
});
afterAll(() => c.app.close());

const signIn = (email: string, passcode: string) => c.call('POST', '/auth/admin/signin', { email, passcode });

describe('admin-login-session', () => {
  it('signs in with email (any case) and the admin passcode', async () => {
    const r = await signIn('OWNER@example.com', OWNER.passcode);
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ expiresIn: 43200, admin: { email: OWNER.email, role: 'owner', name: 'Owner' } });
    expect((await c.call('GET', '/admin/apps', undefined, r.data.accessToken)).status).toBe(200);
    const stored = await c.app.get(AdminsRepository).findByEmail(OWNER.email);
    expect(Date.now() - stored!.lastSignInAt!).toBeLessThan(5_000);
  });

  it('accepts a pasted passcode with spaces', async () => {
    const r = await signIn(OWNER.email, OWNER.passcode.replace(/(.{2})/gu, '$1 '));
    expect(r.status).toBe(200);
  });

  it('answers a wrong passcode with 401 and attempts left', async () => {
    const r = await signIn(OWNER.email, WRONG);
    expect(r.status).toBe(401);
    expect(r.body.error).toMatchObject({ code: 'INVALID_CREDENTIALS', message: MISMATCH, attemptsLeft: 4 });
    await signIn(OWNER.email, OWNER.passcode);
  });

  it('answers an unknown email the same way', async () => {
    const r = await signIn('nobody@example.com', OWNER.passcode);
    expect(r.status).toBe(401);
    expect(r.body.error).toMatchObject({ code: 'INVALID_CREDENTIALS', message: MISMATCH, attemptsLeft: 4 });
    await signIn(OWNER.email, OWNER.passcode);
  });

  it("refuses another admin's passcode with this email", async () => {
    expect((await signIn('mai@example.com', OWNER.passcode)).status).toBe(401);
    expect((await signIn('mai@example.com', '🐢🍋🔔🌈🚲🍇⭐🧊🎈🌽🔑🐱💧🍒🎵🌻⚓🍄🔥🥕')).status).toBe(200);
  });

  it('rejects a malformed passcode the same way', async () => {
    const r = await signIn(OWNER.email, 'hello');
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('INVALID_CREDENTIALS');
    await signIn(OWNER.email, OWNER.passcode);
  });

  it('refuses calls without a session, and forged tokens', async () => {
    expect((await c.call('GET', '/admin/apps')).status).toBe(401);
    const forged = await c.call('GET', '/admin/apps', undefined, 'forged.token.value');
    expect(forged.status).toBe(401);
    expect(forged.body.error).toMatchObject({ code: 'UNAUTHORIZED', message: 'Sign in as an admin to continue.' });
  });

  it('sign-out ends only this session', async () => {
    const a = await c.signIn();
    const b = await c.signIn();
    expect((await c.call('POST', '/auth/signout', undefined, a)).status).toBe(204);
    expect((await c.call('GET', '/admin/apps', undefined, a)).status).toBe(401);
    expect((await c.call('GET', '/admin/apps', undefined, b)).status).toBe(200);
  });

  it('pauses sign-in after 5 wrong passcodes from one IP', async () => {
    let last;
    for (let i = 0; i < 6; i++) last = await signIn(OWNER.email, WRONG);
    expect(last!.status).toBe(429);
    expect(last!.body.error.code).toBe('TOO_MANY_ATTEMPTS');
    expect(last!.body.error.retryAfterSeconds).toBeGreaterThan(0);
    // even the right passcode is refused while paused
    expect((await signIn(OWNER.email, OWNER.passcode)).status).toBe(429);
  });
});
