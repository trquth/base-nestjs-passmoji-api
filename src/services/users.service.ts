import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { generateEmojiCode } from '../common/auth/emoji.js';
import { hashSecret } from '../common/auth/hash.js';
import { ErrorCode, err } from '../common/http/error-code.js';
import { CreateUserDto, GenerateTokenDto, ListUsersQuery } from '../dtos/users.dto.js';
import { AppsRepository } from '../repositories/apps.repository.js';
import { SentLogRepository, type User, UsersRepository } from '../repositories/users.repository.js';
import { MailService, userTokenMail } from './mail.service.js';
import { PendingCodesService } from './pending-codes.service.js';
import { LIFETIME_MS, SettingsService } from './settings.service.js';

export type Channel = 'email' | 'inapp';
/** A token with this much time left (or less) is flagged `soon`. The design shows 8 minutes; the exact limit is TBD. */
export const SOON_MS = 10 * 60_000;
export type TokenState = 'active' | 'none' | 'revoked' | 'expired';

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly sent: SentLogRepository,
    private readonly apps: AppsRepository,
    private readonly settings: SettingsService,
    private readonly pending: PendingCodesService,
    private readonly mail: MailService,
  ) {}

  async create(dto: CreateUserDto) {
    const name = dto.name.trim();
    if (!name) throw err(422, ErrorCode.VALIDATION_ERROR, 'Enter a name.');
    const email = dto.email.trim().toLowerCase();
    if (await this.users.findByEmail(email))
      throw err(422, ErrorCode.UNPROCESSABLE, 'A user with this email already exists.');
    const appIds = [...new Set(dto.appIds)];
    for (const id of appIds) {
      if (!(await this.apps.find(id)))
        throw err(422, ErrorCode.UNPROCESSABLE, 'One of the selected apps does not exist.');
    }
    const user: User = {
      id: randomUUID(),
      name,
      email,
      appIds,
      token: null,
      createdAt: new Date().toISOString(),
    };
    await this.users.save(user);
    if (!dto.sendToken) return { user: this.view(user) };
    const generated = await this.generate(user.id);
    await this.send(user.id, dto.channel ?? 'email');
    return {
      user: this.view((await this.users.find(user.id))!),
      token: generated.token,
      expiresAt: generated.expiresAt,
    };
  }

  async list(q: ListUsersQuery = {}, now = Date.now()) {
    const all = await this.users.list();
    const text = (q.q ?? '').trim().toLowerCase();
    const views = all.map((u) => this.view(u, now));
    type View = (typeof views)[number];
    const inFilter = (v: View) => {
      const f = q.filter ?? 'all';
      return f === 'all' || (f === 'none' ? v.state === 'none' || v.state === 'expired' : v.state === f);
    };
    const matches = (v: View) => !text || v.name.toLowerCase().includes(text) || v.email.includes(text);
    const count = (pred: (v: View) => boolean) => views.filter(pred).length;
    return {
      items: views.filter((v) => matches(v) && inFilter(v)),
      counts: {
        all: views.length,
        active: count((v) => v.state === 'active'),
        revoked: count((v) => v.state === 'revoked'),
        none: count((v) => v.state === 'none' || v.state === 'expired'),
      },
    };
  }

  /** Makes a token and returns it once. An active token is replaced and stops working at once. */
  async generate(id: string, dto: GenerateTokenDto = {}, now = Date.now()) {
    const user = await this.mustFind(id);
    const replaced = this.stateOf(user, now) === 'active';
    const lifetime = dto.expiresIn ?? (await this.settings.tokenLifetime());
    const code = generateEmojiCode();
    user.token = {
      id: randomUUID(),
      hash: await hashSecret(code.join('')),
      generatedAt: now,
      expiresAt: now + LIFETIME_MS[lifetime],
      revoked: false,
    };
    await this.users.save(user);
    this.pending.hold(id, code, now);
    return {
      token: code,
      expiresAt: new Date(user.token.expiresAt).toISOString(),
      replaced,
    };
  }

  async revoke(id: string, now = Date.now()) {
    const user = await this.mustFind(id);
    if (this.stateOf(user, now) !== 'active')
      throw err(409, ErrorCode.UNPROCESSABLE, 'This user has no active token.');
    user.token!.revoked = true;
    await this.users.save(user);
    this.pending.drop(id);
    return { message: `Token for ${user.name} revoked.` };
  }

  /**
   * Delivers the token generated for this user (held 10 minutes) and logs it with all but 3 emojis hidden.
   * `email` sends a real email; `inapp` has no provider yet and is only recorded in the log.
   */
  async send(id: string, channel: Channel, now = Date.now()) {
    const user = await this.mustFind(id);
    const code = this.pending.peek(id, now);
    if (!code || this.stateOf(user, now) !== 'active')
      throw err(409, ErrorCode.UNPROCESSABLE, 'Generate a token first.');
    const expiresAt = new Date(user.token!.expiresAt).toISOString();
    if (channel === 'email') {
      const names: string[] = [];
      for (const appId of user.appIds) {
        const app = await this.apps.find(appId);
        if (app) names.push(app.name);
      }
      try {
        await this.mail.send(
          userTokenMail({ to: user.email, name: user.name, code, apps: names, expiresAt }),
        );
      } catch {
        throw err(502, ErrorCode.MAIL_FAILED, "We couldn't send the email. Copy the token instead.");
      }
    }
    this.pending.drop(id);
    await this.sent.add({
      userId: id,
      email: user.email,
      channel,
      sentAt: new Date(now).toISOString(),
      expiresAt,
      masked: `${code.slice(0, 3).join('')} •••`,
    });
    return { message: `Token sent to ${user.email}.` };
  }

  sentLog() {
    return this.sent.list();
  }

  private stateOf(u: User, now: number): TokenState {
    if (!u.token) return 'none';
    if (u.token.revoked) return 'revoked';
    return u.token.expiresAt <= now ? 'expired' : 'active';
  }

  private view(u: User, now = Date.now()) {
    const state = this.stateOf(u, now);
    const remaining = u.token ? u.token.expiresAt - now : 0;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      appIds: u.appIds,
      state,
      expiresAt: state === 'active' ? new Date(u.token!.expiresAt).toISOString() : null,
      soon: state === 'active' && remaining <= SOON_MS,
    };
  }

  private async mustFind(id: string) {
    const user = await this.users.find(id);
    if (!user) throw err(404, ErrorCode.NOT_FOUND, 'User not found.');
    return user;
  }
}
