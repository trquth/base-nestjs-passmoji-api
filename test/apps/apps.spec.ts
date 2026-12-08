import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { boot, type Client } from '../helpers/app.js';

let c: Client;
let token: string;
const valid = { name: 'Flashcards', redirectUri: 'https://flash.example/auth/callback', scopes: ['profile', 'email'] };

beforeAll(async () => { c = await boot(); token = await c.signIn(); });
afterAll(() => c.app.close());

describe('app-registration', () => {
  it('requires an admin', async () => {
    expect((await c.call('GET', '/admin/apps')).status).toBe(401);
  });

  it('adds an app: enabled, client ID, one-time secret', async () => {
    const r = await c.call('POST', '/admin/apps', valid, token);
    expect(r.status).toBe(201);
    expect(r.data.enabled).toBe(true);
    expect(r.data.platform).toBe('Web');
    expect(r.data.clientId).toMatch(/^pm_flashcards_[0-9a-f]{6}$/);
    expect(r.data.secret).toMatch(/^pm_sk_[0-9a-f]{32}$/);
  });

  it('lists apps without the secret', async () => {
    const r = await c.call('GET', '/admin/apps', undefined, token);
    expect(r.data).toHaveLength(1);
    expect(JSON.stringify(r.data)).not.toMatch(/pm_sk_|secretHash/);
  });

  it('rejects a missing name', async () => {
    const r = await c.call('POST', '/admin/apps', { ...valid, name: '' }, token);
    expect(r.status).toBe(422);
    expect(r.body.error.message).toBe('Enter the app name.');
  });

  it('rejects a duplicate name ignoring case', async () => {
    const r = await c.call('POST', '/admin/apps', { ...valid, name: 'FLASHCARDS' }, token);
    expect(r.status).toBe(422);
    expect(r.body.error.message).toBe('An app with this name already exists.');
  });

  it.each(['http://flash.example/cb', 'not a url', 'flash.example/cb'])('rejects unsafe redirect %s', async (redirectUri) => {
    const r = await c.call('POST', '/admin/apps', { ...valid, name: 'X' + redirectUri.length, redirectUri }, token);
    expect(r.status).toBe(422);
    expect(r.body.error.message).toBe("Use an https:// address or the app's own scheme. Plain http:// is not safe.");
  });

  it('accepts the whole app scheme', async () => {
    const r = await c.call('POST', '/admin/apps', { ...valid, name: 'Dicto.', platform: 'macOS app', redirectUri: 'dicto://auth/callback' }, token);
    expect(r.status).toBe(201);
    expect(r.data.clientId).toMatch(/^pm_dicto_/);
  });

  it('rejects no scopes and unknown scopes', async () => {
    const none = await c.call('POST', '/admin/apps', { ...valid, name: 'S1', scopes: [] }, token);
    expect(none.status).toBe(422);
    expect(none.body.error.message).toBe('Pick at least one thing the app can read.');
    const unknown = await c.call('POST', '/admin/apps', { ...valid, name: 'S2', scopes: ['admin'] }, token);
    expect(unknown.status).toBe(422);
  });

  it('rotates the secret once and keeps the client ID', async () => {
    const [app] = (await c.call('GET', '/admin/apps', undefined, token)).data;
    const r = await c.call('POST', `/admin/apps/${app.id}/secret`, undefined, token);
    expect(r.status).toBe(200);
    expect(r.data.clientId).toBe(app.clientId);
    expect(r.data.secret).toMatch(/^pm_sk_[0-9a-f]{32}$/);
  });

  it('disables and re-enables sign-in', async () => {
    const [app] = (await c.call('GET', '/admin/apps', undefined, token)).data;
    expect((await c.call('PATCH', `/admin/apps/${app.id}`, { enabled: false }, token)).data.enabled).toBe(false);
    expect((await c.call('PATCH', `/admin/apps/${app.id}`, { enabled: true }, token)).data.enabled).toBe(true);
  });

  it('removes an app, then answers 404', async () => {
    const [app] = (await c.call('GET', '/admin/apps', undefined, token)).data;
    expect((await c.call('DELETE', `/admin/apps/${app.id}`, undefined, token)).status).toBe(204);
    expect((await c.call('DELETE', `/admin/apps/${app.id}`, undefined, token)).status).toBe(404);
  });

  it('lists nothing when no apps exist', async () => {
    const all = (await c.call('GET', '/admin/apps', undefined, token)).data;
    for (const a of all) await c.call('DELETE', `/admin/apps/${a.id}`, undefined, token);
    expect((await c.call('GET', '/admin/apps', undefined, token)).data).toEqual([]);
  });
});
