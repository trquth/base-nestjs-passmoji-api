import { Injectable } from '@nestjs/common';
import { isIP } from 'node:net';
import { ErrorCode, err } from '../common/http/error-code.js';
import { IpRecord, IpRepository } from '../repositories/ip.repository.js';
import { AutoBlockRules } from './auto-block-rules.js';

const MIN = 60_000;
export type IpFilter = 'all' | 'blocked' | 'watch' | 'trusted';

export type BlockStatus =
  | { blocked: false }
  | { blocked: true; permanent: boolean; retryAfterSeconds: number | null };
export type FailureOutcome = BlockStatus & { attemptsLeft: number };

const blank = (ip: string): IpRecord => ({
  ip,
  fails: 0,
  windowStart: null,
  lastAt: null,
  apps: [],
  state: 'watch',
  blockedUntil: null,
  blockCount: 0,
  note: '',
});

@Injectable()
export class IpBlockingService {
  constructor(
    private readonly ips: IpRepository,
    private readonly rules: AutoBlockRules,
  ) {}

  /** Whether the IP may try a passcode now. A finished temporary block is lifted here. */
  async check(ip: string, now = Date.now()): Promise<BlockStatus> {
    const rec = await this.settle(await this.ips.get(ip), now);
    return this.statusOf(rec, now);
  }

  /** Records a wrong passcode. A trusted IP is never counted or blocked. */
  async recordFailure(
    ip: string,
    app: string | null = null,
    now = Date.now(),
  ): Promise<FailureOutcome> {
    const rules = await this.rules.current();
    const found = await this.settle(await this.ips.get(ip), now);
    const rec = found ?? blank(ip);
    if (rec.state === 'trusted')
      return { blocked: false, attemptsLeft: rules.attempts };
    const status = this.statusOf(rec, now);
    if (status.blocked) return { ...status, attemptsLeft: 0 };

    if (
      rec.windowStart === null ||
      now - rec.windowStart > rules.windowMinutes * MIN
    ) {
      rec.fails = 0;
      rec.windowStart = now;
    }
    rec.fails += 1;
    rec.lastAt = now;
    if (app && !rec.apps.includes(app)) rec.apps.push(app);

    if (rec.fails >= rules.attempts) {
      const factor = rules.escalate ? 2 ** rec.blockCount : 1;
      rec.state = 'temp';
      rec.blockedUntil = now + rules.blockMinutes * MIN * factor;
      rec.blockCount += 1;
      await this.ips.save(rec);
      return { ...this.statusOf(rec, now), attemptsLeft: 0 } as FailureOutcome;
    }
    await this.ips.save(rec);
    return { blocked: false, attemptsLeft: rules.attempts - rec.fails };
  }

  /** A good sign-in clears the IP's failure count. */
  async recordSuccess(ip: string): Promise<void> {
    const rec = await this.ips.get(ip);
    if (rec && rec.state === 'watch') {
      rec.fails = 0;
      rec.windowStart = null;
      await this.ips.save(rec);
    }
  }

  async list(filter: IpFilter = 'all', now = Date.now()) {
    const rules = await this.rules.current();
    const all: IpRecord[] = [];
    for (const r of await this.ips.list()) {
      const settled = await this.settle(r, now);
      if (settled) all.push(settled);
    }
    const isBlocked = (r: IpRecord) => r.state === 'temp' || r.state === 'perm';
    const match = (r: IpRecord) =>
      filter === 'all'
        ? true
        : filter === 'blocked'
          ? isBlocked(r)
          : r.state === filter;
    const counts = {
      all: all.length,
      blocked: all.filter(isBlocked).length,
      watch: all.filter((r) => r.state === 'watch').length,
      trusted: all.filter((r) => r.state === 'trusted').length,
    };
    const items = all.filter(match).map((r) => ({
      ip: r.ip,
      state: r.state,
      fails: r.fails,
      limit: rules.attempts,
      lastAttemptAt: r.lastAt ? new Date(r.lastAt).toISOString() : null,
      apps: r.apps,
      note: r.note,
      blockedUntil: r.blockedUntil
        ? new Date(r.blockedUntil).toISOString()
        : null,
    }));
    return { items, counts };
  }

  async trust(ip: string, note = '') {
    if (!isIP(ip))
      throw err(
        422,
        ErrorCode.VALIDATION_ERROR,
        'Enter a valid IPv4 or IPv6 address.',
      );
    const rec = (await this.ips.get(ip)) ?? blank(ip);
    if (rec.state === 'trusted')
      throw err(422, ErrorCode.UNPROCESSABLE, 'This IP is already trusted.');
    Object.assign(rec, {
      state: 'trusted',
      fails: 0,
      windowStart: null,
      blockedUntil: null,
      note: note.trim(),
    });
    await this.ips.save(rec);
    return { ip, state: rec.state, note: rec.note };
  }

  async removeTrust(ip: string) {
    const rec = await this.ips.get(ip);
    if (!rec || rec.state !== 'trusted')
      throw err(404, ErrorCode.NOT_FOUND, 'This IP is not trusted.');
    await this.ips.delete(ip);
  }

  async blockPermanently(ip: string) {
    if (!isIP(ip))
      throw err(
        422,
        ErrorCode.VALIDATION_ERROR,
        'Enter a valid IPv4 or IPv6 address.',
      );
    const rec = (await this.ips.get(ip)) ?? blank(ip);
    Object.assign(rec, { state: 'perm', blockedUntil: null });
    await this.ips.save(rec);
    return { ip, state: rec.state };
  }

  async unblock(ip: string, now = Date.now()) {
    const rec = await this.settle(await this.ips.get(ip), now);
    if (!rec || (rec.state !== 'temp' && rec.state !== 'perm'))
      throw err(404, ErrorCode.NOT_FOUND, 'This IP is not blocked.');
    Object.assign(rec, {
      state: 'watch',
      fails: 0,
      windowStart: null,
      blockedUntil: null,
    });
    await this.ips.save(rec);
    return { message: `${ip} unblocked. Its failed attempts were reset.` };
  }

  private async settle(
    rec: IpRecord | null,
    now: number,
  ): Promise<IpRecord | null> {
    if (
      rec &&
      rec.state === 'temp' &&
      rec.blockedUntil !== null &&
      rec.blockedUntil <= now
    ) {
      Object.assign(rec, {
        state: 'watch',
        fails: 0,
        windowStart: null,
        blockedUntil: null,
      });
      await this.ips.save(rec);
    }
    return rec;
  }

  private statusOf(rec: IpRecord | null, now: number): BlockStatus {
    if (!rec) return { blocked: false };
    if (rec.state === 'perm')
      return { blocked: true, permanent: true, retryAfterSeconds: null };
    if (rec.state === 'temp' && rec.blockedUntil !== null) {
      return {
        blocked: true,
        permanent: false,
        retryAfterSeconds: Math.ceil((rec.blockedUntil - now) / 1000),
      };
    }
    return { blocked: false };
  }
}
