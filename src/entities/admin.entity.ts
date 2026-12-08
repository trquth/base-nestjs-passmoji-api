import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { AdminRole, Inactivity } from '../repositories/admins.repository.js';

@Entity('admins')
export class AdminEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_admins' }) id: string;
  @Column('text') name: string;
  /** Lower-cased; unique index `uq_admins_email`. */
  @Column('text') email: string;
  @Column('text') role: AdminRole;
  @Column('text', { name: 'passcode_hash' }) passcodeHash: string;
  @Column('text') inactivity: Inactivity;
  @Column('timestamptz', { name: 'last_sign_in_at', nullable: true }) lastSignInAt: Date | null;
  @Column('timestamptz', { name: 'created_at' }) createdAt: Date;
}
