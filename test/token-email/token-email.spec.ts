import { Logger } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { MailService } from '../../src/services/mail.service.js';
import { UsersService } from '../../src/services/users.service.js';
import { boot, OWNER, type Client } from '../helpers/app.js';

let c: Client;
let owner: string;
let appId: string;
let n = 0;
const mail = () => c.app.get(MailService);

async function userWithToken() {
  n += 1;
  const u = await c.call('POST', '/admin/users', { name: `User ${n}`, email: `user${n}@example.com`, appIds: [appId] }, owner);
  const t = await c.call('POST', `/admin/users/${u.data.user.id}/tokens`, {}, owner);
  return { id: u.data.user.id as string, email: `user${n}@example.com`, token: t.data.token as string[] };
}

beforeAll(async () => {
  c = await boot();
  owner = await c.signIn();
  appId = (await c.call('POST', '/admin/apps', { name: 'Lexigram990', redirectUri: 'https://l.example/cb', scopes: ['email'] }, owner)).data.id;
});
afterAll(() => c.app.close());

describe('token-email', () => {
  it('emails the token to the user and logs it masked', async () => {
    const u = await userWithToken();
    const r = await c.call('POST', `/admin/users/${u.id}/tokens/send`, { channel: 'email' }, owner);
    expect(r.status).toBe(200);
    expect(r.data.message).toBe(`Token sent to ${u.email}.`);
    const sent = mail().outbox.filter((m) => m.to === u.email);
    expect(sent).toHaveLength(1);
    expect(sent[0].subject).toBe('Your Passmoji passcode');
    expect(sent[0].text).toContain(u.token.join(' '));
    expect(sent[0].text).toContain('Lexigram990');
    expect(sent[0].text).toContain('Paste it exactly as you received it.');
    const log = (await c.call('GET', '/admin/token-log', undefined, owner)).data[0];
    expect(log.masked).toBe(`${u.token.slice(0, 3).join('')} •••`);
  });

  it('answers 409 after a send, after revoke, and after 10 minutes', async () => {
    const a = await userWithToken();
    await c.call('POST', `/admin/users/${a.id}/tokens/send`, { channel: 'email' }, owner);
    expect((await c.call('POST', `/admin/users/${a.id}/tokens/send`, { channel: 'email' }, owner)).body.error.message).toBe('Generate a token first.');

    const b = await userWithToken();
    await c.call('DELETE', `/admin/users/${b.id}/tokens/active`, undefined, owner);
    expect((await c.call('POST', `/admin/users/${b.id}/tokens/send`, { channel: 'email' }, owner)).status).toBe(409);

    const d = await userWithToken();
    const users = c.app.get(UsersService);
    await expect(users.send(d.id, 'email', Date.now() + 10 * 60_000 + 1)).rejects.toMatchObject({ status: 409 });
  });

  it('answers 502 MAIL_FAILED when the mail server fails, and the token can be sent again', async () => {
    const u = await userWithToken();
    const spy = vi.spyOn(mail().transport, 'sendMail').mockRejectedValueOnce(new Error('smtp down'));
    const r = await c.call('POST', `/admin/users/${u.id}/tokens/send`, { channel: 'email' }, owner);
    expect(r.status).toBe(502);
    expect(r.body.error).toMatchObject({ code: 'MAIL_FAILED', message: "We couldn't send the email. Copy the token instead." });
    spy.mockRestore();
    expect((await c.call('POST', `/admin/users/${u.id}/tokens/send`, { channel: 'email' }, owner)).status).toBe(200);
  });

  it('emails a new admin passcode, owner only', async () => {
    const add = await c.call('POST', '/admin/admins', { name: 'Bao Ngo', email: 'bao@example.com', role: 'admin', ownerPasscode: OWNER.passcode }, owner);
    const r = await c.call('POST', `/admin/admins/${add.data.admin.id}/passcode/send`, undefined, owner);
    expect(r.status).toBe(200);
    expect(r.data.message).toBe('Passcode sent to bao@example.com.');
    const sent = mail().outbox.find((m) => m.to === 'bao@example.com')!;
    expect(sent.subject).toBe('Your Passmoji Admin passcode');
    expect(sent.text.replace(/ /g, '')).toContain(add.data.passcode);
    const bao = await c.signIn('bao@example.com', add.data.passcode);
    const denied = await c.call('POST', `/admin/admins/${add.data.admin.id}/passcode/send`, undefined, bao);
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe('ADMIN_ROLE_REQUIRED');
  });

  it('never logs the code', async () => {
    const lines: string[] = [];
    const spy = vi.spyOn(Logger.prototype, 'log').mockImplementation((m: unknown) => void lines.push(String(m)));
    const u = await userWithToken();
    await c.call('POST', `/admin/users/${u.id}/tokens/send`, { channel: 'email' }, owner);
    spy.mockRestore();
    expect(lines).toContain(`mail queued to ${u.email}`);
    for (const e of u.token) expect(lines.join('\n')).not.toContain(e);
  });
});
