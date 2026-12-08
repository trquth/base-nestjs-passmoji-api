import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('admin_sessions')
export class AdminSessionEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_admin_sessions' }) id: string;
  /** FK `fk_admin_sessions_admin` → admins(id) ON DELETE CASCADE. */
  @Column('uuid', { name: 'admin_id' }) adminId: string;
  @Column('timestamptz', { name: 'created_at' }) createdAt: Date;
  @Column('timestamptz', { name: 'last_seen_at' }) lastSeenAt: Date;
}
