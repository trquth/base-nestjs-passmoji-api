import { Entity, PrimaryColumn } from 'typeorm';

/** Apps a user may sign in to. No FK to apps: removing an app keeps the assignment. */
@Entity('user_apps')
export class UserAppEntity {
  @PrimaryColumn('uuid', { name: 'user_id', primaryKeyConstraintName: 'pk_user_apps' }) userId: string;
  @PrimaryColumn('uuid', { name: 'app_id', primaryKeyConstraintName: 'pk_user_apps' }) appId: string;
}
