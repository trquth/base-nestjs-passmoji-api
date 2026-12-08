import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { IpState } from '../repositories/ip.repository.js';

/** Failed sign-ins and block state per IP. */
@Entity('ip_records')
export class IpRecordEntity {
  @PrimaryColumn('text', { primaryKeyConstraintName: 'pk_ip_records' }) ip: string;
  @Column('text') state: IpState;
  @Column('integer') fails: number;
  @Column('timestamptz', { name: 'window_start', nullable: true }) windowStart: Date | null;
  @Column('timestamptz', { name: 'last_attempt_at', nullable: true }) lastAttemptAt: Date | null;
  /** Names of the apps tried from this IP. */
  @Column('text', { array: true }) apps: string[];
  @Column('timestamptz', { name: 'blocked_until', nullable: true }) blockedUntil: Date | null;
  @Column('integer', { name: 'block_count' }) blockCount: number;
  @Column('text') note: string;
}
