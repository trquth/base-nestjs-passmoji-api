import { randomBytes } from 'node:crypto';
import { DataSource } from 'typeorm';
import { inject } from 'vitest';
import { dataSourceOptions } from '../../../src/database/db-url.js';
import { boot, type Client } from '../../helpers/app.js';

export const testDatabaseUrl = () => inject('dbUrl');

/** `describe` that skips itself when no test database is configured. */
export const describeDb = describe.skipIf(!testDatabaseUrl());

export interface TestSchema {
  name: string;
  /** Options that pin a DataSource to this schema. */
  extra: Record<string, unknown>;
  /** A DataSource on this schema, for asserting what was written. */
  open(): Promise<DataSource>;
  drop(): Promise<void>;
}

async function admin<T>(fn: (ds: DataSource) => Promise<T>): Promise<T> {
  const ds = new DataSource({ type: 'postgres', url: testDatabaseUrl(), ssl: false, extra: { max: 1 } });
  await ds.initialize();
  try {
    return await fn(ds);
  } finally {
    await ds.destroy();
  }
}

/** Pins the session to the schema. PGlite ignores startup options and has one shared session, so SET it too. */
export const pin = (ds: DataSource, name: string) => ds.query(`SET search_path TO "${name}"`);

/** A new `it_*` schema. With `migrate` (default) the real migrations build it, so CHECKs, FKs and indexes are the real ones. */
export async function createTestSchema(migrate = true): Promise<TestSchema> {
  const name = `it_${randomBytes(4).toString('hex')}`;
  await admin((ds) => ds.query(`CREATE SCHEMA "${name}"`));
  const extra = { max: 1, options: `-c search_path=${name}` };
  const open = async () => {
    const ds = new DataSource(dataSourceOptions(testDatabaseUrl(), extra));
    await ds.initialize();
    await pin(ds, name);
    return ds;
  };
  if (migrate) {
    const ds = await open();
    try {
      await ds.runMigrations({ transaction: 'each' });
    } finally {
      await ds.destroy();
    }
  }
  return {
    name,
    extra,
    open,
    drop: () =>
      process.env.KEEP_TEST_DATA === '1'
        ? Promise.resolve(console.info(`[integration] kept schema "${name}"`))
        : admin((ds) => ds.query(`DROP SCHEMA "${name}" CASCADE`)),
  };
}

/** The real AppModule on Postgres, pinned to the schema, configured like main.ts. */
export async function bootApp(schema: TestSchema): Promise<Client> {
  const c = await boot({ kind: 'postgres', url: testDatabaseUrl(), extra: schema.extra });
  await pin(c.app.get(DataSource), schema.name);
  return c;
}

/** Whether a schema still exists (to check that files clean up after themselves). */
export const schemaExists = (name: string) =>
  admin(async (ds) => ((await ds.query(`SELECT 1 FROM information_schema.schemata WHERE schema_name = $1`, [name])) as unknown[]).length > 0);
