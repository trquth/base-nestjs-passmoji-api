import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryAdminsRepository, MemoryIpRepository, MemorySettingsRepository } from '../../src/common/testing/fakes.js';
import { SettingsService } from '../../src/services/settings.service.js';
import { AutoBlockRules } from '../../src/services/auto-block-rules.js';
import { IpBlockingService } from '../../src/services/ip-blocking.service.js';

const MIN = 60_000;
let svc: IpBlockingService;
let settings: SettingsService;
const T0 = 1_000_000;

beforeEach(() => {
  settings = new SettingsService(new MemorySettingsRepository(), new MemoryAdminsRepository());
  svc = new IpBlockingService(new MemoryIpRepository(), new AutoBlockRules(settings));
});

async function fail(ip: string, n: number, at = T0) {
  let last;
  for (let i = 0; i < n; i++) last = await svc.recordFailure(ip, 'Passmoji Admin', at + i);
  return last!;
}

describe('ip-blocking', () => {
  it('watches an IP below the limit and counts attempts left', async () => {
    const r = await fail('203.0.113.1', 2);
    expect(r).toMatchObject({ blocked: false, attemptsLeft: 3 });
    const list = await svc.list('watch', T0);
    expect(list.items[0]).toMatchObject({ ip: '203.0.113.1', state: 'watch', fails: 2, limit: 5 });
  });

  it('blocks after 5 failures within the window for 15 minutes', async () => {
    const r = await fail('203.0.113.2', 5);
    expect(r).toMatchObject({ blocked: true, permanent: false, attemptsLeft: 0 });
    expect(await svc.check('203.0.113.2', T0 + 4 + 14 * MIN)).toMatchObject({ blocked: true });
    expect(await svc.check('203.0.113.2', T0 + 4 + 15 * MIN)).toEqual({ blocked: false });
  });

  it('does not count failures that fall outside the window', async () => {
    await fail('203.0.113.3', 4);
    const r = await svc.recordFailure('203.0.113.3', null, T0 + 16 * MIN);
    expect(r).toMatchObject({ blocked: false, attemptsLeft: 4 });
  });

  it('doubles the block on a repeat', async () => {
    await fail('203.0.113.4', 5);
    const later = T0 + 20 * MIN;
    const r = await fail('203.0.113.4', 5, later);
    expect(r).toMatchObject({ blocked: true });
    if (r.blocked) expect(r.retryAfterSeconds).toBeGreaterThan(29 * 60);
  });

  it('never counts or blocks a trusted IP', async () => {
    await svc.trust('203.0.113.5', 'Office');
    const r = await fail('203.0.113.5', 20);
    expect(r).toMatchObject({ blocked: false });
    expect(await svc.check('203.0.113.5', T0)).toEqual({ blocked: false });
  });

  it('trust validates the address and refuses a repeat', async () => {
    await expect(svc.trust('not-an-ip')).rejects.toThrow('Enter a valid IPv4 or IPv6 address.');
    await svc.trust('2001:db8::1');
    await expect(svc.trust('2001:db8::1')).rejects.toThrow('This IP is already trusted.');
  });

  it('removes trust, then the IP is treated normally', async () => {
    await svc.trust('203.0.113.6');
    await svc.removeTrust('203.0.113.6');
    expect(await fail('203.0.113.6', 1)).toMatchObject({ attemptsLeft: 4 });
    await expect(svc.removeTrust('203.0.113.99')).rejects.toThrow('This IP is not trusted.');
  });

  it('blocks permanently and unblocks, resetting failures', async () => {
    await svc.blockPermanently('203.0.113.7');
    expect(await svc.check('203.0.113.7', T0 + 99 * 60 * MIN)).toMatchObject({ blocked: true, permanent: true });
    expect((await svc.unblock('203.0.113.7')).message).toBe('203.0.113.7 unblocked. Its failed attempts were reset.');
    expect(await svc.check('203.0.113.7', T0)).toEqual({ blocked: false });
    await expect(svc.unblock('203.0.113.7')).rejects.toThrow('This IP is not blocked.');
  });

  it('lists with filters and counts, and empty when nothing recorded', async () => {
    expect((await svc.list('all', T0)).items).toEqual([]);
    await fail('203.0.113.8', 5);
    await fail('203.0.113.9', 1);
    await svc.trust('203.0.113.10');
    const all = await svc.list('all', T0 + 5);
    expect(all.counts).toEqual({ all: 3, blocked: 1, watch: 1, trusted: 1 });
    expect((await svc.list('blocked', T0 + 5)).items.map((i) => i.ip)).toEqual(['203.0.113.8']);
  });

  it('uses the rules saved in settings', async () => {
    await settings.saveAutoBlock({ attempts: 3, window: 5, block: 60, escalate: false });
    const r = await fail('203.0.113.12', 3);
    expect(r).toMatchObject({ blocked: true });
    if (r.blocked) expect(r.retryAfterSeconds).toBe(60 * 60);
  });

  it('a good sign-in resets the failure count', async () => {
    await fail('203.0.113.11', 3);
    await svc.recordSuccess('203.0.113.11');
    expect(await svc.recordFailure('203.0.113.11', null, T0 + 10)).toMatchObject({ attemptsLeft: 4 });
  });
});
