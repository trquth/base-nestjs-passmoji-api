import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IpRecordEntity } from '../entities/ip-record.entity.js';

export type IpState = 'watch' | 'temp' | 'perm' | 'trusted';

export interface IpRecord {
  ip: string;
  fails: number;
  windowStart: number | null;
  lastAt: number | null;
  apps: string[];
  state: IpState;
  blockedUntil: number | null;
  blockCount: number;
  note: string;
}

export abstract class IpRepository {
  abstract get(ip: string): Promise<IpRecord | null>;
  abstract save(record: IpRecord): Promise<void>;
  abstract delete(ip: string): Promise<void>;
  abstract list(): Promise<IpRecord[]>;
}

const ms = (d: Date | null) => (d ? d.getTime() : null);
const date = (n: number | null) => (n === null ? null : new Date(n));

const toRecord = (r: IpRecordEntity): IpRecord => ({
  ip: r.ip,
  fails: r.fails,
  windowStart: ms(r.windowStart),
  lastAt: ms(r.lastAttemptAt),
  apps: r.apps,
  state: r.state,
  blockedUntil: ms(r.blockedUntil),
  blockCount: r.blockCount,
  note: r.note,
});

@Injectable()
export class TypeOrmIpRepository extends IpRepository {
  constructor(
    @InjectRepository(IpRecordEntity) private readonly rows: Repository<IpRecordEntity>,
  ) {
    super();
  }
  async get(ip: string) {
    const r = await this.rows.findOneBy({ ip });
    return r ? toRecord(r) : null;
  }
  async save(r: IpRecord) {
    await this.rows.save({
      ip: r.ip,
      fails: r.fails,
      windowStart: date(r.windowStart),
      lastAttemptAt: date(r.lastAt),
      apps: r.apps,
      state: r.state,
      blockedUntil: date(r.blockedUntil),
      blockCount: r.blockCount,
      note: r.note,
    });
  }
  async delete(ip: string) {
    await this.rows.delete({ ip });
  }
  async list() {
    return (await this.rows.find({ order: { lastAttemptAt: { direction: 'DESC', nulls: 'LAST' } } })).map(toRecord);
  }
}
