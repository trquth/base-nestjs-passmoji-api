import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { hashSecret } from '../common/auth/hash.js';
import { AdminsRepository, DEFAULT_INACTIVITY } from '../repositories/admins.repository.js';
import { AppsRepository } from '../repositories/apps.repository.js';
import { IpRepository } from '../repositories/ip.repository.js';
import { SentLogRepository, UsersRepository } from '../repositories/users.repository.js';
import { DEMO_ADMINS, DEMO_APPS, DEMO_IPS, DEMO_SENT_LOG, DEMO_USERS } from './demo-data.js';

const MIN = 60_000;
const TOKEN_IDS = ['d1', 'd2', 'd3', 'd4', 'd5'].map((n) => `00000000-0000-4000-8000-0000000000${n}`);

/**
 * Fills an empty API with the admin's demo data. Runs only when SEED_DEMO=true and never in production.
 * Idempotent: it does nothing once any admin, app or user exists, so it never mixes with real data.
 */
@Injectable()
export class DemoSeedService implements OnApplicationBootstrap {
  constructor(
    private readonly admins: AdminsRepository,
    private readonly apps: AppsRepository,
    private readonly users: UsersRepository,
    private readonly ips: IpRepository,
    private readonly sent: SentLogRepository,
  ) {}

  async onApplicationBootstrap() {
    if (
      (await this.admins.list()).length ||
      (await this.apps.list()).length ||
      (await this.users.list()).length
    )
      return;
    const now = Date.now();
    const iso = (ms: number) => new Date(ms).toISOString();

    for (const [i, a] of DEMO_ADMINS.entries()) {
      await this.admins.create({
        id: a.id,
        name: a.name,
        email: a.email,
        role: a.role,
        passcodeHash: await hashSecret(a.passcode),
        inactivity: DEFAULT_INACTIVITY,
        lastSignInAt: i === 0 ? null : now - 2 * 24 * 60 * MIN,
        createdAt: now + i,
      });
    }
    for (const a of DEMO_APPS) {
      await this.apps.save({
        id: a.id,
        name: a.name,
        platform: a.platform,
        redirectUri: a.redirectUri,
        scopes: a.scopes,
        clientId: a.clientId,
        secretHash: await hashSecret(a.secret),
        enabled: a.enabled,
        createdAt: iso(now),
      });
    }
    for (const [i, u] of DEMO_USERS.entries()) {
      const t = u.token;
      await this.users.save({
        id: u.id,
        name: u.name,
        email: u.email,
        appIds: u.appIds,
        createdAt: iso(now + i),
        token: t && {
          id: TOKEN_IDS[i],
          hash: await hashSecret(t.code.join('')),
          generatedAt: now - 60 * MIN,
          expiresAt: now + t.minutesLeft * MIN,
          revoked: t.state === 'revoked',
        },
      });
    }
    for (const i of DEMO_IPS) {
      await this.ips.save({
        ip: i.ip,
        state: i.state,
        fails: i.fails,
        windowStart: i.minutesAgo === null ? null : now - i.minutesAgo * MIN,
        lastAt: i.minutesAgo === null ? null : now - i.minutesAgo * MIN,
        apps: i.apps,
        blockedUntil: i.blockedMinutes ? now + i.blockedMinutes * MIN : null,
        blockCount: i.state === 'temp' ? 1 : 0,
        note: i.note ?? '',
      });
    }
    for (const s of [...DEMO_SENT_LOG].reverse()) {
      await this.sent.add({
        userId: s.userId,
        email: s.email,
        channel: s.channel,
        masked: s.masked,
        sentAt: iso(now - s.minutesAgo * MIN),
        expiresAt: iso(now - s.minutesAgo * MIN + s.lifetimeMinutes * MIN),
      });
    }
    new Logger('DemoSeed').warn(
      `Seeded demo data: ${DEMO_ADMINS.length} admins, ${DEMO_APPS.length} apps, ${DEMO_USERS.length} users, ${DEMO_IPS.length} IPs. Not for production.`,
    );
  }
}
