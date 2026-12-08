import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('users')
export class UserEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_users' }) id: string;
  @Column('text') name: string;
  /** Lower-cased; unique index `uq_users_email`. */
  @Column('text') email: string;
  @Column('timestamptz', { name: 'created_at' }) createdAt: Date;
}
