import { Injectable } from '@nestjs/common';
import { checkPasscode } from '../common/auth/passcode.js';
import { ErrorCode, err } from '../common/http/error-code.js';
import { AppsRepository } from '../repositories/apps.repository.js';
import { UsersRepository } from '../repositories/users.repository.js';
import { paused, WRONG_CREDENTIALS } from './admin-login-session.service.js';
import { IpBlockingService } from './ip-blocking.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly apps: AppsRepository,
    private readonly users: UsersRepository,
    private readonly ips: IpBlockingService,
  ) {}

  /**
   * A user signs in to a client app with their email and the passcode an admin sent them.
   * Exactly one passcode comparison runs per request; every mismatch answers the same way.
   */
  async signIn(clientId: string, email: string, passcode: string, ip: string, now = Date.now()) {
    const app = await this.apps.findByClientId(clientId);
    if (!app) throw err(404, ErrorCode.NOT_FOUND, 'App not found.');
    // A turned-off app refuses before any passcode is looked at.
    if (!app.enabled)
      throw err(403, ErrorCode.FORBIDDEN, `Sign-in to ${app.name} is turned off.`);

    const status = await this.ips.check(ip, now);
    if (status.blocked) throw paused(status.retryAfterSeconds);

    const user = await this.users.findByEmail(email.trim().toLowerCase());
    const live = user?.token && !user.token.revoked && user.token.expiresAt > now ? user.token : null;
    const matches = await checkPasscode(passcode, live?.hash);
    if (!matches || !user || !user.appIds.includes(app.id)) {
      const outcome = await this.ips.recordFailure(ip, app.name, now);
      if (outcome.blocked) throw paused(outcome.retryAfterSeconds);
      throw err(401, ErrorCode.INVALID_CREDENTIALS, WRONG_CREDENTIALS, {
        attemptsLeft: outcome.attemptsLeft,
      });
    }
    await this.ips.recordSuccess(ip);
    return {
      redirectUri: app.redirectUri,
      message: `Taking you back to ${app.name}…`,
      user: {
        id: user.id,
        ...(app.scopes.includes('profile') ? { name: user.name } : {}),
        ...(app.scopes.includes('email') ? { email: user.email } : {}),
      },
    };
  }
}
