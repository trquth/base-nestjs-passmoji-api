import { decodeJwt } from 'jose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SessionRepository } from '../../src/repositories/session.repository.js';
import { boot, OWNER, type Client } from '../helpers/app.js';

const SECOND = { email: 'second@example.com', passcode: '🐢🍋🔔🌈🚲🍇⭐🧊🎈🌽🔑🐱💧🍒🎵🌻⚓🍄🔥🥕' };
let c: Client;
let token: string;
beforeAll(async () => {
  c = await boot();
  token = await c.signIn();
  await c.addAdmin(SECOND.email, 'owner', SECOND.passcode);
});
afterAll(() => c.app.close());

/** Makes a session look idle for `minutes`. */
async function idle(t: string, minutes: number) {
  const sid = decodeJwt(t).sid as string;
  await c.app.get(SessionRepository).touch(sid, Date.now() - minutes * 60_000);
}

describe('admin-settings', () => {
  it('requires an owner session', async () => {
    expect((await c.call('GET', '/admin/settings')).status).toBe(401);
  });

  it('starts with the design defaults', async () => {
    const r = await c.call('GET', '/admin/settings', undefined, token);
    expect(r.data).toEqual({ tokenLifetime: '1h', autoBlock: { attempts: 5, window: 15, block: 15, escalate: true }, sessionInactivity: '30m' });
  });

  it('saves token lifetime and rejects others', async () => {
    const ok = await c.call('PUT', '/admin/settings/tokens', { lifetime: '24h' }, token);
    expect(ok.status).toBe(200);
    expect(ok.body.message).toBe('Token settings saved.');
    expect((await c.call('PUT', '/admin/settings/tokens', { lifetime: '2h' }, token)).status).toBe(422);
    expect((await c.call('GET', '/admin/settings', undefined, token)).data.tokenLifetime).toBe('24h');
  });

  it('saves auto-block rules and rejects values outside the choices', async () => {
    const ok = await c.call('PUT', '/admin/settings/auto-block', { attempts: 3, window: 60, block: 1440, escalate: false }, token);
    expect(ok.status).toBe(200);
    expect(ok.body.message).toBe('Auto-block rules saved.');
    for (const bad of [{ attempts: 4 }, { window: 0 }, { block: -1 }, { escalate: 'yes' }]) {
      const r = await c.call('PUT', '/admin/settings/auto-block', { attempts: 5, window: 15, block: 15, escalate: true, ...bad }, token);
      expect(r.status).toBe(422);
    }
  });

  it("saves the caller's own inactivity only", async () => {
    const r = await c.call('PUT', '/admin/settings/session', { inactivity: '15m' }, token);
    expect(r.status).toBe(200);
    expect(r.data).toEqual({ message: 'Admin account settings saved.', sessionInactivity: '15m' });
    const second = await c.signIn(SECOND.email, SECOND.passcode);
    expect((await c.call('GET', '/admin/settings', undefined, second)).data.sessionInactivity).toBe('30m');
    expect((await c.call('PUT', '/admin/settings/session', { inactivity: 'weekly' }, token)).status).toBe(422);
  });

  it("signs out an idle session by its own admin's setting", async () => {
    await c.call('PUT', '/admin/settings/session', { inactivity: '15m' }, token);
    const mine = await c.signIn();
    const theirs = await c.signIn(SECOND.email, SECOND.passcode);
    await c.call('PUT', '/admin/settings/session', { inactivity: 'never' }, theirs);
    await idle(mine, 20);
    await idle(theirs, 20);
    const r = await c.call('GET', '/admin/settings', undefined, mine);
    expect(r.status).toBe(401);
    expect(r.body.error).toMatchObject({ code: 'UNAUTHORIZED', message: 'You were signed out after being away. Sign in again.' });
    expect((await c.call('GET', '/admin/settings', undefined, mine)).status).toBe(401);
    expect((await c.call('GET', '/admin/settings', undefined, theirs)).status).toBe(200);
    await c.call('PUT', '/admin/settings/session', { inactivity: '30m' }, token);
  });

  it('refuses a rotation that is not confirmed', async () => {
    expect((await c.call('POST', '/admin/settings/admin-passcode', {}, token)).status).toBe(422);
    expect((await c.call('POST', '/admin/settings/admin-passcode', { confirm: false }, token)).status).toBe(422);
    expect((await c.call('POST', '/auth/admin/signin', { email: OWNER.email, passcode: OWNER.passcode })).status).toBe(200);
  });

  it("rotates only the caller's passcode: old one fails, their other sessions end, this one stays", async () => {
    const other = await c.signIn();
    const second = await c.signIn(SECOND.email, SECOND.passcode);
    const r = await c.call('POST', '/admin/settings/admin-passcode', { confirm: true }, token);
    expect(r.status).toBe(200);
    expect(Array.from(new Intl.Segmenter().segment(r.data.passcode))).toHaveLength(20);
    expect((await c.call('GET', '/admin/settings', undefined, token)).status).toBe(200);
    expect((await c.call('GET', '/admin/settings', undefined, other)).status).toBe(401);
    expect((await c.call('GET', '/admin/settings', undefined, second)).status).toBe(200);
    expect((await c.call('POST', '/auth/admin/signin', { email: OWNER.email, passcode: OWNER.passcode })).status).toBe(401);
    expect((await c.call('POST', '/auth/admin/signin', { email: OWNER.email, passcode: r.data.passcode })).status).toBe(200);
    expect((await c.call('POST', '/auth/admin/signin', { email: SECOND.email, passcode: SECOND.passcode })).status).toBe(200);
  });

  it('is owner-only', async () => {
    await c.addAdmin('helper@example.com', 'admin', SECOND.passcode);
    const helper = await c.signIn('helper@example.com', SECOND.passcode);
    for (const [m, p, b] of [
      ['GET', '/admin/settings', undefined],
      ['PUT', '/admin/settings/tokens', { lifetime: '1h' }],
      ['PUT', '/admin/settings/session', { inactivity: '1h' }],
      ['POST', '/admin/settings/admin-passcode', { confirm: true }],
    ] as const) {
      const r = await c.call(m, p, b, helper);
      expect(r.status).toBe(403);
      expect(r.body.error.code).toBe('ADMIN_ROLE_REQUIRED');
    }
  });
});
