import type { MigrationInterface, QueryRunner } from 'typeorm';

/** "Sign out after inactivity" moves from the global settings row to each admin. */
export class AdminInactivity1796600200000 implements MigrationInterface {
  name = 'AdminInactivity1796600200000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE admins ADD COLUMN inactivity text NOT NULL DEFAULT '30m'`);
    await q.query(`UPDATE admins SET inactivity = s.session_inactivity FROM settings s WHERE s.id = 1`);
    await q.query(`ALTER TABLE admins
      ADD CONSTRAINT ck_admins_inactivity CHECK (inactivity IN ('15m', '30m', '1h', 'never'))`);
    await q.query(`ALTER TABLE settings DROP COLUMN session_inactivity`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE settings ADD COLUMN session_inactivity text NOT NULL DEFAULT '1h'`);
    await q.query(`UPDATE settings SET session_inactivity = coalesce(
      (SELECT inactivity FROM admins WHERE role = 'owner' ORDER BY created_at LIMIT 1), '1h') WHERE id = 1`);
    await q.query(`ALTER TABLE admins DROP CONSTRAINT ck_admins_inactivity`);
    await q.query(`ALTER TABLE admins DROP COLUMN inactivity`);
  }
}
