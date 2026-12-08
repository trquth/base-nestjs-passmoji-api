import { Injectable } from '@nestjs/common';
import {
  type Admin,
  AdminsRepository,
  type CreateAdminOutcome,
  type Inactivity,
} from '../../repositories/admins.repository.js';
import { type ClientApp, AppsRepository } from '../../repositories/apps.repository.js';
import { HealthRepository } from '../../repositories/health.repository.js';
import { type IpRecord, IpRepository } from '../../repositories/ip.repository.js';
import { type AdminSession, SessionRepository } from '../../repositories/session.repository.js';
import {
  type AppSettings,
  DEFAULT_SETTINGS,
  SettingsRepository,
} from '../../repositories/settings.repository.js';
import {
  type SentLogEntry,
  SentLogRepository,
  type User,
  UsersRepository,
} from '../../repositories/users.repository.js';

/**
 * In-memory repositories for unit tests (`AppModule.forRoot({ store: 'memory' })`).
 * They copy on every read and write, like a database, so a test cannot change stored data by mutating
 * an object it got back.
 */
const copy = <T>(v: T): T => structuredClone(v);

@Injectable()
export class MemoryAdminsRepository extends AdminsRepository {
  private readonly rows = new Map<string, Admin>();
  async list() {
    return [...this.rows.values()].sort((a, b) => a.createdAt - b.createdAt).map(copy);
  }
  async findById(id: string) {
    const a = this.rows.get(id);
    return a ? copy(a) : null;
  }
  async findByEmail(email: string) {
    const a = [...this.rows.values()].find((x) => x.email === email.toLowerCase());
    return a ? copy(a) : null;
  }
  async create(a: Admin): Promise<CreateAdminOutcome> {
    if (await this.findByEmail(a.email)) return { result: 'email_taken' };
    this.rows.set(a.id, copy({ ...a, email: a.email.toLowerCase() }));
    return { result: 'ok' };
  }
  async remove(id: string) {
    this.sessions?.dropAdmin(id);
    return this.rows.delete(id);
  }
  async setPasscodeHash(id: string, hash: string) {
    const a = this.rows.get(id);
    if (a) a.passcodeHash = hash;
  }
  async setInactivity(id: string, value: Inactivity) {
    const a = this.rows.get(id);
    if (a) a.inactivity = value;
  }
  async touchSignIn(id: string, at: number) {
    const a = this.rows.get(id);
    if (a) a.lastSignInAt = at;
  }
  /** Mirrors ON DELETE CASCADE from admins to admin_sessions. */
  sessions?: MemorySessionRepository;
}

@Injectable()
export class MemorySessionRepository extends SessionRepository {
  private readonly rows = new Map<string, AdminSession>();
  async create(s: AdminSession) {
    this.rows.set(s.id, copy(s));
  }
  async find(id: string) {
    const s = this.rows.get(id);
    return s ? copy(s) : null;
  }
  async touch(id: string, at: number) {
    const s = this.rows.get(id);
    if (s) s.lastSeenAt = at;
  }
  async delete(id: string) {
    this.rows.delete(id);
  }
  async deleteForAdmin(adminId: string, keepId: string | null) {
    for (const s of this.rows.values())
      if (s.adminId === adminId && s.id !== keepId) this.rows.delete(s.id);
  }
  dropAdmin(adminId: string) {
    void this.deleteForAdmin(adminId, null);
  }
}

@Injectable()
export class MemoryAppsRepository extends AppsRepository {
  private readonly rows = new Map<string, ClientApp>();
  async list() {
    return [...this.rows.values()].map(copy);
  }
  async find(id: string) {
    const a = this.rows.get(id);
    return a ? copy(a) : null;
  }
  async findByName(name: string) {
    const a = [...this.rows.values()].find((x) => x.name.toLowerCase() === name.toLowerCase());
    return a ? copy(a) : null;
  }
  async findByClientId(clientId: string) {
    const a = [...this.rows.values()].find((x) => x.clientId === clientId);
    return a ? copy(a) : null;
  }
  async save(app: ClientApp) {
    this.rows.set(app.id, copy(app));
  }
  async delete(id: string) {
    return this.rows.delete(id);
  }
}

@Injectable()
export class MemoryIpRepository extends IpRepository {
  private readonly rows = new Map<string, IpRecord>();
  async get(ip: string) {
    const r = this.rows.get(ip);
    return r ? copy(r) : null;
  }
  async save(r: IpRecord) {
    this.rows.set(r.ip, copy(r));
  }
  async delete(ip: string) {
    this.rows.delete(ip);
  }
  async list() {
    return [...this.rows.values()].map(copy);
  }
}

@Injectable()
export class MemorySettingsRepository extends SettingsRepository {
  private value: AppSettings = copy(DEFAULT_SETTINGS);
  async get() {
    return copy(this.value);
  }
  async save(s: AppSettings) {
    this.value = copy(s);
  }
}

@Injectable()
export class MemoryUsersRepository extends UsersRepository {
  private readonly rows = new Map<string, User>();
  async list() {
    return [...this.rows.values()].map(copy);
  }
  async find(id: string) {
    const u = this.rows.get(id);
    return u ? copy(u) : null;
  }
  async findByEmail(email: string) {
    const u = [...this.rows.values()].find((x) => x.email === email.toLowerCase());
    return u ? copy(u) : null;
  }
  async save(u: User) {
    this.rows.set(u.id, copy({ ...u, email: u.email.toLowerCase() }));
  }
}

@Injectable()
export class MemorySentLogRepository extends SentLogRepository {
  private readonly rows: SentLogEntry[] = [];
  async add(e: SentLogEntry) {
    this.rows.unshift(copy(e));
  }
  async list() {
    return this.rows.map(copy);
  }
}

@Injectable()
export class MemoryHealthRepository extends HealthRepository {
  up = true;
  async ping() {
    return this.up;
  }
}
