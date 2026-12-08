import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { checkPasscode, newPasscode } from '../common/auth/passcode.js';
import { ACCESS_TTL_SECONDS, TokenService } from '../common/auth/token.service.js';
import { ErrorCode, err } from '../common/http/error-code.js';
import { AdminsRepository } from '../repositories/admins.repository.js';
import { SessionRepository } from '../repositories/session.repository.js';
import { IpBlockingService } from './ip-blocking.service.js';

export const WRONG_CREDENTIALS =
  "That email and passcode don't match, or the passcode has expired.";
/** App name recorded against an IP for failed admin passcodes. */
export const ADMIN_APP = 'Passmoji Admin';

export function paused(retryAfterSeconds: number | null) {
  return err(429, ErrorCode.TOO_MANY_ATTEMPTS, 'Sign-in is paused for a while.', {
    retryAfterSeconds,
  });
}

@Injectable()
export class AdminLoginSessionService {
  constructor(
    private readonly admins: AdminsRepository,
    private readonly sessions: SessionRepository,
    private readonly tokens: TokenService,
    private readonly ips: IpBlockingService,
  ) {}

  /** Email + the admin's own passcode. Wrong email and wrong passcode answer the same way. */
  async signIn(email: string, passcode: string, ip: string, now = Date.now()) {
    const status = await this.ips.check(ip, now);
    if (status.blocked) throw paused(status.retryAfterSeconds);

    const admin = await this.admins.findByEmail(email.trim().toLowerCase());
    if (!(await checkPasscode(passcode, admin?.passcodeHash)) || !admin) {
      const outcome = await this.ips.recordFailure(ip, ADMIN_APP, now);
      if (outcome.blocked) throw paused(outcome.retryAfterSeconds);
      throw err(401, ErrorCode.INVALID_CREDENTIALS, WRONG_CREDENTIALS, {
        attemptsLeft: outcome.attemptsLeft,
      });
    }
    await this.ips.recordSuccess(ip);
    await this.admins.touchSignIn(admin.id, now);
    const id = randomUUID();
    await this.sessions.create({ id, adminId: admin.id, createdAt: now, lastSeenAt: now });
    return {
      accessToken: await this.tokens.sign(id),
      expiresIn: ACCESS_TTL_SECONDS,
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
    };
  }

  /** A new passcode for this admin: their old one stops working and their other devices are signed out. */
  async rotatePasscode(adminId: string, currentSessionId: string) {
    const { code, hash } = await newPasscode();
    await this.admins.setPasscodeHash(adminId, hash);
    await this.sessions.deleteForAdmin(adminId, currentSessionId);
    return {
      passcode: code,
      message: 'This is the only time the full passcode is shown.',
    };
  }

  /** Ends this device's session only. */
  signOut(sessionId: string) {
    return this.sessions.delete(sessionId);
  }
}
