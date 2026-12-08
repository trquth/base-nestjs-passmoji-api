import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Admins get a name, an email (their sign-in) and a role. An instance that already has its single admin
 * passcode keeps it: that row becomes the owner, with the email in ADMIN_EMAIL.
 */
export class AdminAccounts1796600100000 implements MigrationInterface {
  name = 'AdminAccounts1796600100000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE admins
      ADD COLUMN name text NULL,
      ADD COLUMN email text NULL,
      ADD COLUMN role text NULL,
      ADD COLUMN last_sign_in_at timestamptz NULL`);
    const [{ count }] = (await q.query(`SELECT count(*)::int AS count FROM admins`)) as { count: number }[];
    if (count > 0) {
      const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
      if (!email)
        throw new Error('ADMIN_EMAIL is required to turn the existing admin passcode into the first owner.');
      await q.query(`UPDATE admins SET name = 'Owner', email = $1, role = 'owner'`, [email]);
    }
    await q.query(`ALTER TABLE admins
      ALTER COLUMN name SET NOT NULL,
      ALTER COLUMN email SET NOT NULL,
      ALTER COLUMN role SET NOT NULL,
      ADD CONSTRAINT ck_admins_role CHECK (role IN ('owner', 'admin')),
      ADD CONSTRAINT ck_admins_email_lower CHECK (email = lower(email))`);
    await q.query(`CREATE UNIQUE INDEX uq_admins_email ON admins (email)`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX uq_admins_email`);
    await q.query(`ALTER TABLE admins
      DROP CONSTRAINT ck_admins_email_lower,
      DROP CONSTRAINT ck_admins_role,
      DROP COLUMN last_sign_in_at,
      DROP COLUMN role,
      DROP COLUMN email,
      DROP COLUMN name`);
  }
}
