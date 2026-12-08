import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AdminContext } from '../common/auth/decorators.js';
import { checkPasscode, newPasscode } from '../common/auth/passcode.js';
import { ErrorCode, err } from '../common/http/error-code.js';
import { loadEnv } from '../config/env.js';
import { AddAdminDto } from '../dtos/admins.dto.js';
import {
  type Admin,
  AdminsRepository,
  DEFAULT_INACTIVITY,
} from '../repositories/admins.repository.js';
import { ADMIN_APP, paused } from './admin-login-session.service.js';
import { IpBlockingService } from './ip-blocking.service.js';
import { adminPasscodeMail, MailService } from './mail.service.js';
import { PendingCodesService } from './pending-codes.service.js';

const view = (a: Admin) => ({ id: a.id, name: a.name, email: a.email, role: a.role });
const heldKey = (id: string) => `admin:${id}`;
const segments = (s: string) => Array.from(new Intl.Segmenter().segment(s), (x) => x.segment);

@Injectable()
export class AdminsService {
  constructor(
    private readonly admins: AdminsRepository,
    private readonly ips: IpBlockingService,
    private readonly pending: PendingCodesService,
    private readonly mail: MailService,
  ) {}

  async me(caller: AdminContext) {
    return view(await this.mustFind(caller.id));
  }

  async list(caller: AdminContext) {
    return (await this.admins.list()).map((a) => ({
      ...view(a),
      lastSignInAt: a.lastSignInAt ? new Date(a.lastSignInAt).toISOString() : null,
      you: a.id === caller.id,
    }));
  }

  /** Owner only, confirmed with the owner's own passcode. The new admin's passcode is returned once. */
  async add(caller: AdminContext, dto: AddAdminDto, ip: string, now = Date.now()) {
    if (!dto.name.trim()) throw err(422, ErrorCode.VALIDATION_ERROR, 'Enter a name.');
    await this.confirmOwner(caller, dto.ownerPasscode, ip, now);
    const { code, hash } = await newPasscode();
    const admin: Admin = {
      id: randomUUID(),
      name: dto.name.trim(),
      email: dto.email.trim().toLowerCase(),
      role: dto.role,
      passcodeHash: hash,
      inactivity: DEFAULT_INACTIVITY,
      lastSignInAt: null,
      createdAt: now,
    };
    if ((await this.admins.create(admin)).result === 'email_taken')
      throw err(422, ErrorCode.EMAIL_TAKEN, 'An admin with this email already exists.');
    this.pending.hold(heldKey(admin.id), segments(code), now);
    return { admin: view(admin), passcode: code };
  }

  /** Owner only, confirmed with the owner's own passcode. The removed admin is signed out at once. */
  async remove(caller: AdminContext, id: string, ownerPasscode: string, ip: string, now = Date.now()) {
    if (id === caller.id)
      throw err(422, ErrorCode.CANNOT_REMOVE_SELF, "You can't remove yourself.");
    if (!(await this.admins.findById(id)))
      throw err(404, ErrorCode.ADMIN_NOT_FOUND, 'Admin not found.');
    await this.confirmOwner(caller, ownerPasscode, ip, now);
    await this.admins.remove(id);
    this.pending.drop(heldKey(id));
  }

  /** Emails a just-made admin passcode (held for 10 minutes after the admin was added). */
  async sendPasscode(id: string, now = Date.now()) {
    const admin = await this.mustFind(id);
    const code = this.pending.peek(heldKey(id), now);
    if (!code)
      throw err(409, ErrorCode.UNPROCESSABLE, 'This passcode can no longer be sent. Copy it instead.');
    try {
      await this.mail.send(
        adminPasscodeMail({
          to: admin.email,
          name: admin.name,
          role: admin.role,
          code: code.join(''),
          adminUrl: loadEnv().adminUrl,
        }),
      );
    } catch {
      throw err(502, ErrorCode.MAIL_FAILED, "We couldn't send the email. Copy the passcode instead.");
    }
    this.pending.drop(heldKey(id));
    return { message: `Passcode sent to ${admin.email}.` };
  }

  /** A wrong owner passcode counts as a failed sign-in for the caller's IP. */
  private async confirmOwner(caller: AdminContext, passcode: string, ip: string, now: number) {
    const status = await this.ips.check(ip, now);
    if (status.blocked) throw paused(status.retryAfterSeconds);
    const owner = await this.mustFind(caller.id);
    if (await checkPasscode(passcode, owner.passcodeHash)) return;
    const outcome = await this.ips.recordFailure(ip, ADMIN_APP, now);
    if (outcome.blocked) throw paused(outcome.retryAfterSeconds);
    throw err(401, ErrorCode.INVALID_CREDENTIALS, 'That passcode is not right.', {
      attemptsLeft: outcome.attemptsLeft,
    });
  }

  private async mustFind(id: string) {
    const a = await this.admins.findById(id);
    if (!a) throw err(404, ErrorCode.ADMIN_NOT_FOUND, 'Admin not found.');
    return a;
  }
}
