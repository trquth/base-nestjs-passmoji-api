import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { isUuid } from '../common/data/uuid.js';
import { DataSource, In, IsNull, Repository } from 'typeorm';
import { TokenDeliveryEntity } from '../entities/token-delivery.entity.js';
import { UserAppEntity } from '../entities/user-app.entity.js';
import { UserTokenEntity } from '../entities/user-token.entity.js';
import { UserEntity } from '../entities/user.entity.js';

export interface UserToken {
  id: string;
  hash: string;
  generatedAt: number;
  expiresAt: number;
  revoked: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  appIds: string[];
  /** The latest token, live or not. */
  token: UserToken | null;
  createdAt: string;
}

export interface SentLogEntry {
  userId: string;
  email: string;
  channel: 'email' | 'inapp';
  sentAt: string;
  expiresAt: string;
  /** First 3 emojis then hidden dots. The rest of the code is never logged. */
  masked: string;
}

export abstract class UsersRepository {
  abstract list(): Promise<User[]>;
  abstract find(id: string): Promise<User | null>;
  abstract findByEmail(email: string): Promise<User | null>;
  /** Saves the user, their apps and their latest token. A new token revokes the previous live one. */
  abstract save(user: User): Promise<void>;
}

export abstract class SentLogRepository {
  abstract add(entry: SentLogEntry): Promise<void>;
  abstract list(): Promise<SentLogEntry[]>;
}

const toToken = (t: UserTokenEntity): UserToken => ({
  id: t.id,
  hash: t.hash,
  generatedAt: t.createdAt.getTime(),
  expiresAt: t.expiresAt.getTime(),
  revoked: t.revokedAt !== null,
});

/** Writes users, user_apps and user_tokens together: listed in docs/architecture.md as a multi-table repository. */
@Injectable()
export class TypeOrmUsersRepository extends UsersRepository {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
  ) {
    super();
  }

  async list() {
    return this.load(await this.users.find({ order: { createdAt: 'ASC' } }));
  }
  async find(id: string) {
    if (!isUuid(id)) return null;
    const r = await this.users.findOneBy({ id });
    return r ? (await this.load([r]))[0] : null;
  }
  async findByEmail(email: string) {
    const r = await this.users.findOneBy({ email: email.toLowerCase() });
    return r ? (await this.load([r]))[0] : null;
  }

  async save(u: User) {
    await this.ds.transaction(async (m) => {
      await m.getRepository(UserEntity).save({
        id: u.id,
        name: u.name,
        email: u.email.toLowerCase(),
        createdAt: new Date(u.createdAt),
      });
      const apps = m.getRepository(UserAppEntity);
      await apps.delete({ userId: u.id });
      if (u.appIds.length)
        await apps.insert(u.appIds.map((appId) => ({ userId: u.id, appId })));
      if (!u.token) return;
      const tokens = m.getRepository(UserTokenEntity);
      const t = u.token;
      const existing = await tokens.findOneBy({ id: t.id });
      if (existing) {
        await tokens.update(
          { id: t.id },
          {
            expiresAt: new Date(t.expiresAt),
            revokedAt: t.revoked ? (existing.revokedAt ?? new Date()) : null,
          },
        );
        return;
      }
      // At most one live token per user (partial unique index): revoke the old one first.
      await tokens.update(
        { userId: u.id, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
      await tokens.insert({
        id: t.id,
        userId: u.id,
        hash: t.hash,
        createdAt: new Date(t.generatedAt),
        expiresAt: new Date(t.expiresAt),
        revokedAt: t.revoked ? new Date() : null,
      });
    });
  }

  private async load(rows: UserEntity[]): Promise<User[]> {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);
    const apps = await this.ds
      .getRepository(UserAppEntity)
      .find({ where: { userId: In(ids) }, order: { appId: 'ASC' } });
    const tokens = await this.ds
      .getRepository(UserTokenEntity)
      .find({ where: { userId: In(ids) }, order: { createdAt: 'DESC' } });
    const latest = new Map<string, UserTokenEntity>();
    for (const t of tokens) if (!latest.has(t.userId)) latest.set(t.userId, t);
    return rows.map((r) => {
      const t = latest.get(r.id);
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        appIds: apps.filter((a) => a.userId === r.id).map((a) => a.appId),
        token: t ? toToken(t) : null,
        createdAt: r.createdAt.toISOString(),
      };
    });
  }
}

@Injectable()
export class TypeOrmSentLogRepository extends SentLogRepository {
  constructor(
    @InjectRepository(TokenDeliveryEntity)
    private readonly rows: Repository<TokenDeliveryEntity>,
  ) {
    super();
  }
  async add(e: SentLogEntry) {
    await this.rows.insert({
      userId: e.userId,
      email: e.email,
      channel: e.channel,
      masked: e.masked,
      sentAt: new Date(e.sentAt),
      expiresAt: new Date(e.expiresAt),
    });
  }
  async list() {
    return (await this.rows.find({ order: { sentAt: 'DESC' } })).map((r) => ({
      userId: r.userId,
      email: r.email,
      channel: r.channel,
      masked: r.masked,
      sentAt: r.sentAt.toISOString(),
      expiresAt: r.expiresAt.toISOString(),
    }));
  }
}
