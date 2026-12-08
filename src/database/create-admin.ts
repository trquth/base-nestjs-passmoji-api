import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { DataSource } from 'typeorm';
import { newPasscode } from '../common/auth/passcode.js';
import { databaseUrl } from '../config/env.js';
import { EMAIL } from '../dtos/users.dto.js';
import { dataSourceOptions } from './db-url.js';

export interface CreateAdminArgs {
  name?: string;
  email: string;
  role?: 'owner' | 'admin';
  /** Give an existing admin a new passcode (lost passcode) and sign them out everywhere. */
  reset?: boolean;
}

/**
 * Creates an admin (the first owner on a fresh database) or resets an admin's passcode.
 * Returns the new passcode; the caller prints it once. It is never logged or stored in plain form.
 */
export async function createAdmin(ds: DataSource, args: CreateAdminArgs): Promise<{ passcode: string; created: boolean }> {
  const email = args.email.trim().toLowerCase();
  if (!EMAIL.test(email)) throw new Error('Enter a valid email address with --email.');
  const { code, hash } = await newPasscode();
  const [existing] = (await ds.query(`SELECT id FROM admins WHERE email = $1`, [email])) as { id: string }[];
  if (args.reset) {
    if (!existing) throw new Error(`No admin has the email ${email}.`);
    await ds.transaction(async (m) => {
      await m.query(`UPDATE admins SET passcode_hash = $1 WHERE id = $2`, [hash, existing.id]);
      await m.query(`DELETE FROM admin_sessions WHERE admin_id = $1`, [existing.id]);
    });
    return { passcode: code, created: false };
  }
  if (existing) throw new Error(`An admin with the email ${email} already exists. Use --reset for a new passcode.`);
  const name = (args.name ?? '').trim();
  if (!name) throw new Error('Enter a name with --name.');
  const role = args.role ?? 'owner';
  if (role !== 'owner' && role !== 'admin') throw new Error('--role must be owner or admin.');
  await ds.query(
    `INSERT INTO admins (id, name, email, role, passcode_hash, inactivity, created_at) VALUES ($1, $2, $3, $4, $5, '30m', now())`,
    [randomUUID(), name, email, role, hash],
  );
  return { passcode: code, created: true };
}

async function main() {
  const { values } = parseArgs({
    options: {
      name: { type: 'string' },
      email: { type: 'string' },
      role: { type: 'string' },
      reset: { type: 'boolean', default: false },
    },
  });
  if (!values.email) throw new Error('Usage: pnpm db:create-admin --name "Linh" --email linh@example.com [--role owner|admin] [--reset]');
  const ds = new DataSource(dataSourceOptions(databaseUrl()));
  await ds.initialize();
  try {
    const r = await createAdmin(ds, {
      name: values.name,
      email: values.email,
      role: values.role as CreateAdminArgs['role'],
      reset: values.reset,
    });
    process.stdout.write(
      `${r.created ? 'Admin created' : 'Passcode reset'} for ${values.email.toLowerCase()}.\n` +
        `Passcode (shown once, save it now):\n\n  ${r.passcode}\n\n`,
    );
  } finally {
    await ds.destroy();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => {
    process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
    process.exit(1);
  });
}
