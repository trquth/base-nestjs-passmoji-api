import { DynamicModule, Global, Module, Provider } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  MemoryAdminsRepository,
  MemoryAppsRepository,
  MemoryHealthRepository,
  MemoryIpRepository,
  MemorySentLogRepository,
  MemorySessionRepository,
  MemorySettingsRepository,
  MemoryUsersRepository,
} from '../common/testing/fakes.js';
import { databaseUrl } from '../config/env.js';
import { dataSourceOptions } from '../database/db-url.js';
import { ENTITIES } from '../database/entities.js';
import { AdminsRepository, TypeOrmAdminsRepository } from '../repositories/admins.repository.js';
import { AppsRepository, TypeOrmAppsRepository } from '../repositories/apps.repository.js';
import { HealthRepository, TypeOrmHealthRepository } from '../repositories/health.repository.js';
import { IpRepository, TypeOrmIpRepository } from '../repositories/ip.repository.js';
import { SessionRepository, TypeOrmSessionRepository } from '../repositories/session.repository.js';
import { SettingsRepository, TypeOrmSettingsRepository } from '../repositories/settings.repository.js';
import {
  SentLogRepository,
  TypeOrmSentLogRepository,
  TypeOrmUsersRepository,
  UsersRepository,
} from '../repositories/users.repository.js';

export type Store =
  | { kind: 'postgres'; url?: string; extra?: Record<string, unknown> }
  | { kind: 'memory' };

const TOKENS = [
  AdminsRepository,
  SessionRepository,
  AppsRepository,
  IpRepository,
  SettingsRepository,
  UsersRepository,
  SentLogRepository,
  HealthRepository,
];

/** Provides every repository to the whole app: Postgres in production, in-memory fakes for unit tests. */
@Global()
@Module({})
export class RepositoriesModule {
  static forRoot(store: Store): DynamicModule {
    if (store.kind === 'memory') {
      const sessions = new MemorySessionRepository();
      const admins = new MemoryAdminsRepository();
      admins.sessions = sessions;
      const providers: Provider[] = [
        { provide: AdminsRepository, useValue: admins },
        { provide: SessionRepository, useValue: sessions },
        { provide: AppsRepository, useClass: MemoryAppsRepository },
        { provide: IpRepository, useClass: MemoryIpRepository },
        { provide: SettingsRepository, useClass: MemorySettingsRepository },
        { provide: UsersRepository, useClass: MemoryUsersRepository },
        { provide: SentLogRepository, useClass: MemorySentLogRepository },
        { provide: HealthRepository, useClass: MemoryHealthRepository },
      ];
      return { module: RepositoriesModule, providers, exports: TOKENS };
    }
    const url = store.url ?? databaseUrl();
    return {
      module: RepositoriesModule,
      imports: [
        TypeOrmModule.forRoot(dataSourceOptions(url, store.extra)),
        TypeOrmModule.forFeature(ENTITIES),
      ],
      providers: [
        { provide: AdminsRepository, useClass: TypeOrmAdminsRepository },
        { provide: SessionRepository, useClass: TypeOrmSessionRepository },
        { provide: AppsRepository, useClass: TypeOrmAppsRepository },
        { provide: IpRepository, useClass: TypeOrmIpRepository },
        { provide: SettingsRepository, useClass: TypeOrmSettingsRepository },
        { provide: UsersRepository, useClass: TypeOrmUsersRepository },
        { provide: SentLogRepository, useClass: TypeOrmSentLogRepository },
        { provide: HealthRepository, useClass: TypeOrmHealthRepository },
      ],
      exports: TOKENS,
    };
  }
}
