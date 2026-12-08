import { AdminSessionEntity } from '../entities/admin-session.entity.js';
import { AdminEntity } from '../entities/admin.entity.js';
import { AppEntity } from '../entities/app.entity.js';
import { IpRecordEntity } from '../entities/ip-record.entity.js';
import { SettingsEntity } from '../entities/settings.entity.js';
import { TokenDeliveryEntity } from '../entities/token-delivery.entity.js';
import { UserAppEntity } from '../entities/user-app.entity.js';
import { UserTokenEntity } from '../entities/user-token.entity.js';
import { UserEntity } from '../entities/user.entity.js';

/** Every entity. A new entity is added here. */
export const ENTITIES = [
  AdminEntity,
  AdminSessionEntity,
  UserEntity,
  UserAppEntity,
  UserTokenEntity,
  AppEntity,
  IpRecordEntity,
  SettingsEntity,
  TokenDeliveryEntity,
];
