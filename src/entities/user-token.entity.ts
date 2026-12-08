import { Column, Entity, PrimaryColumn } from 'typeorm';

/** A user's tokens. Partial unique index `uq_user_tokens_live` keeps one non-revoked row per user. */
@Entity('user_tokens')
export class UserTokenEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_user_tokens' }) id: string;
  @Column('uuid', { name: 'user_id' }) userId: string;
  /** SHA-256 pre-hash then bcrypt. Never the plain token. */
  @Column('text') hash: string;
  @Column('timestamptz', { name: 'created_at' }) createdAt: Date;
  @Column('timestamptz', { name: 'expires_at' }) expiresAt: Date;
  @Column('timestamptz', { name: 'revoked_at', nullable: true }) revokedAt: Date | null;
}
