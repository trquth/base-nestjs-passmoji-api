import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_PASSCODE, DEMO_ADMINS } from '../../src/mock/demo-data.js';

process.env.SEED_DEMO = 'true';

let c: import('../helpers/app.js').Client;
let admin: string;

beforeAll(async () => {
  const { boot } = await import('../helpers/app.js');
  c = await boot();
  admin = (await c.call('POST', '/auth/admin/signin', { email: 'admin@example.com', passcode: DEMO_ADMIN_PASSCODE })).data.accessToken;
});
afterAll(() => {
  delete process.env.SEED_DEMO;
  return c.app.close();
});

describe('demo data', () => {
  it('signs in as the demo owner', () => expect(admin).toBeTruthy());

  it('seeds the owner and an admin', async () => {
    const r = (await c.call('GET', '/admin/admins', undefined, admin)).data;
    const demo = r.filter((a: any) => DEMO_ADMINS.some((d) => d.email === a.email));
    expect(demo.map((a: any) => [a.email, a.role])).toEqual([
      ['admin@example.com', 'owner'],
      ['mai.do@example.com', 'admin'],
    ]);
    const mai = await c.call('POST', '/auth/admin/signin', { email: 'mai.do@example.com', passcode: DEMO_ADMINS[1].passcode });
    expect(mai.data.admin.role).toBe('admin');
  });

  it('seeds the 3 apps with their client IDs', async () => {
    const apps = (await c.call('GET', '/admin/apps', undefined, admin)).data;
    expect(apps.map((a: any) => a.clientId)).toEqual(['pm_dicto_7f3a91', 'pm_lexigram990_2c8e04', 'pm_piclingo_b91d5e']);
    expect(JSON.stringify(apps)).not.toMatch(/pm_sk_|secretHash/);
  });

  it('seeds users in every token state', async () => {
    const r = (await c.call('GET', '/admin/users', undefined, admin)).data;
    expect(r.counts).toEqual({ all: 5, active: 2, revoked: 1, none: 2 });
    const by = Object.fromEntries(r.items.map((u: any) => [u.name, u]));
    expect(by['Linh Tran'].state).toBe('active');
    expect(by['An Pham']).toMatchObject({ state: 'active', soon: true });
    expect(by['Minh Nguyen'].state).toBe('none');
    expect(by['Hoa Le'].state).toBe('revoked');
    expect(by['Quang Vo'].state).toBe('expired');
  });

  it('seeds IPs in every state and the sent log', async () => {
    const r = (await c.call('GET', '/admin/security/ips', undefined, admin)).data;
    expect(r.counts).toEqual({ all: 5, blocked: 2, watch: 1, trusted: 2 });
    const log = (await c.call('GET', '/admin/token-log', undefined, admin)).data;
    expect(log.map((l: any) => l.email)).toEqual(['linh.tran@example.com', 'an.pham@example.com']);
  });

  it('keeps the design settings', async () => {
    const s = (await c.call('GET', '/admin/settings', undefined, admin)).data;
    expect(s).toMatchObject({ tokenLifetime: '1h', sessionInactivity: '30m' });
  });

  it('lets a demo user sign in to a client app with email and the demo token', async () => {
    const linh = '🐢🍒🔔🌈🍌🚲🎁🌙🔥🍄⭐🐶💧🥕⚓🍇🎵🌻🧊🚀';
    const ok = await c.call('POST', '/auth/signin', { clientId: 'pm_lexigram990_2c8e04', email: 'linh.tran@example.com', passcode: linh });
    expect(ok.status).toBe(200);
    expect(ok.data.redirectUri).toBe('https://lexigram990.example.com/callback');
    // Linh is not assigned to Dicto.
    expect((await c.call('POST', '/auth/signin', { clientId: 'pm_dicto_7f3a91', email: 'linh.tran@example.com', passcode: linh })).status).toBe(401);
  });

  it('does not seed a revoked or expired token', async () => {
    const hoa = '🎵🍋🌵⭐🚲🍄🐱🔥🍇🎁💧🌽🌞🥕⚡🍌🐶🧊🍉🚀';
    expect((await c.call('POST', '/auth/signin', { clientId: 'pm_piclingo_b91d5e', email: 'hoa.le@example.com', passcode: hoa })).status).toBe(401);
  });
});
