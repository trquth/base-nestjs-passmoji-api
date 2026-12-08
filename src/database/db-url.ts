import type { DataSourceOptions } from 'typeorm';
import { ENTITIES } from './entities.js';
import { MIGRATIONS } from './migrations/index.js';

/** TLS unless the URL says `sslmode=disable` or the host is local (Neon always needs TLS). */
export function sslFor(url: string): false | { rejectUnauthorized: boolean } {
  const u = new URL(url);
  if (u.searchParams.get('sslmode') === 'disable') return false;
  if (['localhost', '127.0.0.1', '::1'].includes(u.hostname)) return false;
  return { rejectUnauthorized: true };
}

/** Options shared by the app, the CLI and the tests. `synchronize` is always off: migrations own the schema. */
export function dataSourceOptions(
  url: string,
  extra: Record<string, unknown> = {},
): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    ssl: sslFor(url),
    entities: ENTITIES,
    migrations: MIGRATIONS,
    migrationsTableName: 'migrations',
    synchronize: false,
    extra: { connectionTimeoutMillis: 10_000, ...extra },
  };
}
