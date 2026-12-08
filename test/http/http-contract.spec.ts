import { HttpException } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AllExceptionsFilter } from '../../src/common/http/exception.filter.js';
import { boot, type Client } from '../helpers/app.js';

let c: Client;
let token: string;
beforeAll(async () => {
  c = await boot({ kind: 'memory' }, { ...process.env, CORS_ORIGINS: 'https://admin.example.com, http://localhost:5173' });
  token = await c.signIn();
});
afterAll(() => c.app.close());

describe('http-contract', () => {
  it('wraps a success body in the envelope', async () => {
    const r = await c.call('GET', '/admin/settings', undefined, token);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ success: true, message: 'OK', data: { tokenLifetime: '1h' } });
    expect(Date.parse(r.body.timestamp)).not.toBeNaN();
  });

  it("uses the body's own message", async () => {
    const r = await c.call('PUT', '/admin/settings/tokens', { lifetime: '1h' }, token);
    expect(r.body).toMatchObject({ success: true, message: 'Token settings saved.' });
  });

  it('keeps a 204 body empty', async () => {
    const app = (await c.call('POST', '/admin/apps', { name: 'Tmp', redirectUri: 'tmp://cb', scopes: ['email'] }, token)).data;
    const r = await c.call('DELETE', `/admin/apps/${app.id}`, undefined, token);
    expect(r.status).toBe(204);
    expect(r.body).toBeNull();
  });

  it('lists every failing field in details', async () => {
    const r = await c.call('POST', '/admin/users', { name: '', email: 'nope', appIds: ['x'] }, token);
    expect(r.status).toBe(422);
    expect(r.body).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Enter a name.' } });
    expect(r.body.error.details.map((d: any) => d.field)).toEqual(['name', 'email']);
    expect(Date.parse(r.body.timestamp)).not.toBeNaN();
  });

  it('refuses unknown fields', async () => {
    const r = await c.call('PUT', '/admin/settings/tokens', { lifetime: '1h', extra: 1 }, token);
    expect(r.status).toBe(422);
    expect(r.body.error.details[0].field).toBe('extra');
  });

  it('answers an unknown route with 404 NOT_FOUND', async () => {
    const r = await c.call('GET', '/nope', undefined, token);
    expect(r.status).toBe(404);
    expect(r.body).toMatchObject({ success: false, error: { code: 'NOT_FOUND', message: 'Not found.' } });
  });

  it('never leaks an unexpected error', () => {
    let status = 0;
    let json: any;
    const res = { status: (s: number) => ((status = s), res), json: (b: unknown) => (json = b), setHeader: () => res };
    const host = { switchToHttp: () => ({ getResponse: () => res }) } as any;
    const filter = new AllExceptionsFilter();
    (filter as any).logger = { error: () => {} };
    filter.catch(new Error('db password is hunter2'), host);
    expect([status, json.error]).toEqual([500, { code: 'INTERNAL_ERROR', message: 'Something went wrong.' }]);
    filter.catch(new HttpException('Bad gateway internals', 502), host);
    expect([status, json.error.message]).toEqual([502, 'Something went wrong.']);
  });

  it('allows listed origins only', async () => {
    const pre = (origin: string) =>
      fetch(c.base + '/api/admin/apps', {
        method: 'OPTIONS',
        headers: { origin, 'access-control-request-method': 'DELETE', 'access-control-request-headers': 'authorization' },
      });
    const ok = await pre('https://admin.example.com');
    expect(ok.headers.get('access-control-allow-origin')).toBe('https://admin.example.com');
    expect(ok.headers.get('access-control-allow-methods')).toContain('DELETE');
    expect(ok.headers.get('access-control-allow-headers')).toContain('Authorization');
    const other = await pre('https://evil.example.com');
    expect(other.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('serves the API docs outside production', async () => {
    const r = await fetch(c.base + '/api/docs-json');
    expect(r.status).toBe(200);
    const doc = (await r.json()) as any;
    expect(doc.info.title).toBe('Passmoji API');
    expect(Object.keys(doc.paths)).toContain('/api/admin/admins');
  });
});

describe('http-contract in production', () => {
  it('hides the docs unless SWAGGER_ENABLED', async () => {
    const p = await boot({ kind: 'memory' }, { ...process.env, NODE_ENV: 'production' });
    expect((await fetch(p.base + '/api/docs-json')).status).toBe(404);
    await p.app.close();
  });

  it('puts the docs behind Basic auth when enabled', async () => {
    const p = await boot({ kind: 'memory' }, { ...process.env, NODE_ENV: 'production', SWAGGER_ENABLED: 'true', SWAGGER_USER: 'docs', SWAGGER_PASSWORD: 'secret-pass' });
    const basic = (u: string, pw: string) => ({ authorization: 'Basic ' + Buffer.from(`${u}:${pw}`).toString('base64') });
    expect((await fetch(p.base + '/api/docs-json')).status).toBe(401);
    expect((await fetch(p.base + '/api/docs-json', { headers: basic('docs', 'wrong') })).status).toBe(401);
    expect((await fetch(p.base + '/api/docs-json', { headers: basic('docs', 'secret-pass') })).status).toBe(200);
    await p.app.close();
  });
});
