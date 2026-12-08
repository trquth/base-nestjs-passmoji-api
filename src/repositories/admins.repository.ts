import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUuid } from '../common/data/uuid.js';
import { Repository } from 'typeorm';
import { AdminEntity } from '../entities/admin.entity.js';

export type AdminRole = 'owner' | 'admin';
export type Inactivity = '15m' | '30m' | '1h' | 'never';
export const DEFAULT_INACTIVITY: Inactivity = '30m';

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  passcodeHash: string;
  inactivity: Inactivity;
  lastSignInAt: number | null;
  createdAt: number;
}

const UNIQUE_VIOLATION = '23505';

export type CreateAdminOutcome = { result: 'ok' } | { result: 'email_taken' };

/** People who can open Passmoji Admin. Emails are stored lower-cased. */
export abstract class AdminsRepository {
  abstract list(): Promise<Admin[]>;
  abstract findById(id: string): Promise<Admin | null>;
  abstract findByEmail(email: string): Promise<Admin | null>;
  abstract create(admin: Admin): Promise<CreateAdminOutcome>;
  /** Deletes the admin and, with them, every session they have. */
  abstract remove(id: string): Promise<boolean>;
  abstract setPasscodeHash(id: string, hash: string): Promise<void>;
  abstract setInactivity(id: string, value: Inactivity): Promise<void>;
  abstract touchSignIn(id: string, at: number): Promise<void>;
}

const toAdmin = (r: AdminEntity): Admin => ({
  id: r.id,
  name: r.name,
  email: r.email,
  role: r.role,
  passcodeHash: r.passcodeHash,
  inactivity: r.inactivity,
  lastSignInAt: r.lastSignInAt ? r.lastSignInAt.getTime() : null,
  createdAt: r.createdAt.getTime(),
});

@Injectable()
export class TypeOrmAdminsRepository extends AdminsRepository {
  constructor(
    @InjectRepository(AdminEntity) private readonly rows: Repository<AdminEntity>,
  ) {
    super();
  }
  async list() {
    return (await this.rows.find({ order: { createdAt: 'ASC' } })).map(toAdmin);
  }
  async findById(id: string) {
    if (!isUuid(id)) return null;
    const r = await this.rows.findOneBy({ id });
    return r ? toAdmin(r) : null;
  }
  async findByEmail(email: string) {
    const r = await this.rows.findOneBy({ email: email.toLowerCase() });
    return r ? toAdmin(r) : null;
  }
  async create(a: Admin): Promise<CreateAdminOutcome> {
    try {
      await this.rows.insert({
        id: a.id,
        name: a.name,
        email: a.email.toLowerCase(),
        role: a.role,
        passcodeHash: a.passcodeHash,
        inactivity: a.inactivity,
        lastSignInAt: a.lastSignInAt ? new Date(a.lastSignInAt) : null,
        createdAt: new Date(a.createdAt),
      });
      return { result: 'ok' };
    } catch (e) {
      if ((e as { code?: string }).code === UNIQUE_VIOLATION) return { result: 'email_taken' };
      throw e;
    }
  }
  async remove(id: string) {
    if (!isUuid(id)) return false;
    // admin_sessions.admin_id cascades.
    return ((await this.rows.delete({ id })).affected ?? 0) > 0;
  }
  async setPasscodeHash(id: string, hash: string) {
    await this.rows.update({ id }, { passcodeHash: hash });
  }
  async setInactivity(id: string, value: Inactivity) {
    await this.rows.update({ id }, { inactivity: value });
  }
  async touchSignIn(id: string, at: number) {
    await this.rows.update({ id }, { lastSignInAt: new Date(at) });
  }
}
