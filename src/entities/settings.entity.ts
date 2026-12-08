import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { TokenLifetime } from '../repositories/settings.repository.js';

/** Single row (id = 1) of global settings. */
@Entity('settings')
export class SettingsEntity {
  @PrimaryColumn('integer', { primaryKeyConstraintName: 'pk_settings' }) id: number;
  @Column('text', { name: 'token_lifetime' }) tokenLifetime: TokenLifetime;
  @Column('integer', { name: 'block_attempts' }) blockAttempts: number;
  @Column('integer', { name: 'block_window' }) blockWindow: number;
  @Column('integer', { name: 'block_minutes' }) blockMinutes: number;
  @Column('boolean', { name: 'block_escalate' }) blockEscalate: boolean;
}
