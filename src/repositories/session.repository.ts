import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUuid } from '../common/data/uuid.js';
import { Not, Repository } from 'typeorm';
import { AdminSessionEntity } from '../entities/admin-session.entity.js';

export interface AdminSession {
  id: string;
  adminId: string;
  createdAt: number;
  lastSeenAt: number;
}

export abstract class SessionRepository {
  abstract create(session: AdminSession): Promise<void>;
  abstract find(id: string): Promise<AdminSession | null>;
  abstract touch(id: string, at: number): Promise<void>;
  abstract delete(id: string): Promise<void>;
  /** Ends every session of this admin except `keepId` (used when they rotate their passcode). */
  abstract deleteForAdmin(adminId: string, keepId: string | null): Promise<void>;
}

const toSession = (r: AdminSessionEntity): AdminSession => ({
  id: r.id,
  adminId: r.adminId,
  createdAt: r.createdAt.getTime(),
  lastSeenAt: r.lastSeenAt.getTime(),
});

@Injectable()
export class TypeOrmSessionRepository extends SessionRepository {
  constructor(
    @InjectRepository(AdminSessionEntity)
    private readonly rows: Repository<AdminSessionEntity>,
  ) {
    super();
  }
  async create(s: AdminSession) {
    await this.rows.insert({
      id: s.id,
      adminId: s.adminId,
      createdAt: new Date(s.createdAt),
      lastSeenAt: new Date(s.lastSeenAt),
    });
  }
  async find(id: string) {
    if (!isUuid(id)) return null;
    const r = await this.rows.findOneBy({ id });
    return r ? toSession(r) : null;
  }
  async touch(id: string, at: number) {
    await this.rows.update({ id }, { lastSeenAt: new Date(at) });
  }
  async delete(id: string) {
    await this.rows.delete({ id });
  }
  async deleteForAdmin(adminId: string, keepId: string | null) {
    await this.rows.delete(keepId ? { adminId, id: Not(keepId) } : { adminId });
  }
}
