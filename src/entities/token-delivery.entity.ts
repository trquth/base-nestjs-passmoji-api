import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** The sent-token log. Only the first 3 emojis are stored. */
@Entity('token_deliveries')
export class TokenDeliveryEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'pk_token_deliveries' }) id: string;
  @Column('uuid', { name: 'user_id' }) userId: string;
  @Column('text') email: string;
  @Column('text') channel: 'email' | 'inapp';
  @Column('text') masked: string;
  @Column('timestamptz', { name: 'sent_at' }) sentAt: Date;
  @Column('timestamptz', { name: 'expires_at' }) expiresAt: Date;
}
