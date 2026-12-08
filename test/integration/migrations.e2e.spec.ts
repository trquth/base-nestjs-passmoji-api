import { afterEach, expect, it } from 'vitest';
import { MIGRATIONS } from '../../src/database/migrations/index.js';
import { createTestSchema, describeDb, type TestSchema } from './support/harness.js';

let schema: TestSchema | null = null;
afterEach(async () => {
  await schema?.drop();
  schema = null;
});

const tables = async (s: TestSchema) => {
  const ds = await s.open();
  try {
    const rows = (await ds.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = $1 ORDER BY table_name`,
      [s.name],
    )) as { table_name: string }[];
    return rows.map((r) => r.table_name);
  } finally {
    await ds.destroy();
  }
};

describeDb('data-persistence: migrations', () => {
  it('migrate builds every table, and revert once per migration empties the schema', async () => {
    schema = await createTestSchema();
    expect(await tables(schema)).toEqual([
      'admin_sessions', 'admins', 'apps', 'ip_records', 'migrations', 'settings',
      'token_deliveries', 'user_apps', 'user_tokens', 'users',
    ]);
    const ds = await schema.open();
    for (let i = 0; i < MIGRATIONS.length; i++) await ds.undoLastMigration({ transaction: 'each' });
    await ds.destroy();
    expect(await tables(schema)).toEqual(['migrations']);
  });

  it('turns an existing single admin passcode into the owner named by ADMIN_EMAIL', async () => {
    schema = await createTestSchema(false);
    const ds = await schema.open();
    const q = ds.createQueryRunner();
    try {
      await new MIGRATIONS[0]().up(q);
      await q.query(`INSERT INTO admins (id, passcode_hash) VALUES (gen_random_uuid(), 'hash')`);
      delete process.env.ADMIN_EMAIL;
      // As migration:run does: each migration in its own transaction, rolled back when it throws.
      await q.startTransaction();
      await expect(new MIGRATIONS[1]().up(q)).rejects.toThrow(/ADMIN_EMAIL/);
      await q.rollbackTransaction();
      process.env.ADMIN_EMAIL = 'Owner@Example.com';
      await new MIGRATIONS[1]().up(q);
      await new MIGRATIONS[2]().up(q);
      const [row] = await q.query(`SELECT email, role, name, inactivity, passcode_hash FROM admins`);
      expect(row).toEqual({ email: 'owner@example.com', role: 'owner', name: 'Owner', inactivity: '1h', passcode_hash: 'hash' });
    } finally {
      delete process.env.ADMIN_EMAIL;
      await q.release();
      await ds.destroy();
    }
  });
});
