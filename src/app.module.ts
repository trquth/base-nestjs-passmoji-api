import { DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AllExceptionsFilter } from './common/http/exception.filter.js';
import { ResponseInterceptor } from './common/http/response.interceptor.js';
import { validationPipe } from './common/http/validation.js';
import { DemoSeedModule } from './mock/demo-seed.module.js';
import { AdminLoginSessionModule } from './modules/admin-login-session.module.js';
import { AdminsModule } from './modules/admins.module.js';
import { AppsModule } from './modules/apps.module.js';
import { AuthCoreModule } from './modules/auth-core.module.js';
import { AuthModule } from './modules/auth.module.js';
import { HealthModule } from './modules/health.module.js';
import { IpBlockingModule } from './modules/ip-blocking.module.js';
import { RepositoriesModule, type Store } from './modules/repositories.module.js';
import { SettingsModule } from './modules/settings.module.js';
import { UsersModule } from './modules/users.module.js';

@Module({})
export class AppModule {
  /** Postgres (`DATABASE_URL`) in production; `{ kind: 'memory' }` for unit tests. */
  static forRoot(store: Store = { kind: 'postgres' }): DynamicModule {
    // Demo data is opt-in (SEED_DEMO=true) and refused in production.
    const demo =
      process.env.SEED_DEMO === 'true' && process.env.NODE_ENV !== 'production'
        ? [DemoSeedModule]
        : [];
    return {
      module: AppModule,
      imports: [
        RepositoriesModule.forRoot(store),
        AuthCoreModule,
        SettingsModule,
        IpBlockingModule,
        AdminLoginSessionModule,
        AdminsModule,
        AppsModule,
        UsersModule,
        AuthModule,
        HealthModule,
        ...demo,
      ],
      providers: [
        { provide: APP_PIPE, useFactory: validationPipe },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
      ],
    };
  }
}
