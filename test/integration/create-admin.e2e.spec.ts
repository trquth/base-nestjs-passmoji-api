import { afterAll, beforeAll, expect, it } from 'vitest';
import type { DataSource } from 'typeorm';
import { createAdmin } from '../../src/database/create-admin.js';
import { bootApp, createTestSchema, describeDb, type TestSchema } from './support/harness.js';

let schema: TestSchema;
let ds: DataSource;
beforeAll(async () => {
  schema = await createTestSchema();
  ds = await schema.open();
});
afterAll(async () => {
  await ds.destroy();
  await schema.drop();
});

describeDb('admin-accounts: first owner', () => {
  it('creates the first owner and prints a working passcode', async () => {
    const r = await createAdmin(ds, { name: 'Linh', email: 'Linh@Example.com' });
    expect(r.created).toBe(true);
    expect(Array.from(new Intl.Segmenter().segment(r.passcode))).toHaveLength(20);
    const [row] = await ds.query(`SELECT name, email, role, passcode_hash FROM admins`);
    expect(row).toMatchObject({ name: 'Linh', email: 'linh@example.com', role: 'owner' });
    expect(row.passcode_hash).not.toContain(r.passcode.slice(0, 2));
    const c = await bootApp(schema);
    expect((await c.call('POST', '/auth/admin/signin', { email: 'linh@example.com', passcode: r.passcode })).status).toBe(200);
    await c.app.close();
  });

  it('refuses a second admin with the same email, and resets a lost passcode', async () => {
    await expect(createAdmin(ds, { name: 'Linh', email: 'linh@example.com' })).rejects.toThrow(/already exists/);
    const r = await createAdmin(ds, { email: 'linh@example.com', reset: true });
    expect(r.created).toBe(false);
    const c = await bootApp(schema);
    expect((await c.call('POST', '/auth/admin/signin', { email: 'linh@example.com', passcode: r.passcode })).status).toBe(200);
    await c.app.close();
  });
});
