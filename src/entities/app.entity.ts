import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('apps')
export class AppEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_apps' }) id: string;
  /** Unique ignoring case: index `uq_apps_name`. */
  @Column('text') name: string;
  @Column('text') platform: string;
  @Column('text', { name: 'redirect_uri' }) redirectUri: string;
  @Column('text', { array: true }) scopes: string[];
  @Column('text', { name: 'client_id' }) clientId: string;
  @Column('text', { name: 'secret_hash' }) secretHash: string;
  @Column('boolean') enabled: boolean;
  @Column('timestamptz', { name: 'created_at' }) createdAt: Date;
}
