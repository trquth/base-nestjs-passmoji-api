import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Every table of the in-memory API, as it stood before admin accounts (one admin passcode). */
export class Init1796600000000 implements MigrationInterface {
  name = 'Init1796600000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE admins (
      id uuid NOT NULL,
      passcode_hash text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT pk_admins PRIMARY KEY (id)
    )`);
    await q.query(`CREATE TABLE admin_sessions (
      id uuid NOT NULL,
      admin_id uuid NOT NULL,
      created_at timestamptz NOT NULL,
      last_seen_at timestamptz NOT NULL,
      CONSTRAINT pk_admin_sessions PRIMARY KEY (id),
      CONSTRAINT fk_admin_sessions_admin FOREIGN KEY (admin_id) REFERENCES admins (id) ON DELETE CASCADE
    )`);
    await q.query(`CREATE INDEX ix_admin_sessions_admin ON admin_sessions (admin_id)`);
    await q.query(`CREATE TABLE users (
      id uuid NOT NULL,
      name text NOT NULL,
      email text NOT NULL,
      created_at timestamptz NOT NULL,
      CONSTRAINT pk_users PRIMARY KEY (id),
      CONSTRAINT ck_users_email_lower CHECK (email = lower(email))
    )`);
    await q.query(`CREATE UNIQUE INDEX uq_users_email ON users (email)`);
    await q.query(`CREATE TABLE user_apps (
      user_id uuid NOT NULL,
      app_id uuid NOT NULL,
      CONSTRAINT pk_user_apps PRIMARY KEY (user_id, app_id),
      CONSTRAINT fk_user_apps_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )`);
    await q.query(`CREATE TABLE user_tokens (
      id uuid NOT NULL,
      user_id uuid NOT NULL,
      hash text NOT NULL,
      created_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      revoked_at timestamptz NULL,
      CONSTRAINT pk_user_tokens PRIMARY KEY (id),
      CONSTRAINT fk_user_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )`);
    await q.query(`CREATE UNIQUE INDEX uq_user_tokens_live ON user_tokens (user_id) WHERE revoked_at IS NULL`);
    await q.query(`CREATE INDEX ix_user_tokens_user ON user_tokens (user_id, created_at DESC)`);
    await q.query(`CREATE TABLE apps (
      id uuid NOT NULL,
      name text NOT NULL,
      platform text NOT NULL,
      redirect_uri text NOT NULL,
      scopes text[] NOT NULL,
      client_id text NOT NULL,
      secret_hash text NOT NULL,
      enabled boolean NOT NULL,
      created_at timestamptz NOT NULL,
      CONSTRAINT pk_apps PRIMARY KEY (id),
      CONSTRAINT ck_apps_platform CHECK (platform IN ('macOS app', 'Web', 'iOS', 'Android'))
    )`);
    await q.query(`CREATE UNIQUE INDEX uq_apps_name ON apps (lower(name))`);
    await q.query(`CREATE UNIQUE INDEX uq_apps_client_id ON apps (client_id)`);
    await q.query(`CREATE TABLE ip_records (
      ip text NOT NULL,
      state text NOT NULL,
      fails integer NOT NULL DEFAULT 0,
      window_start timestamptz NULL,
      last_attempt_at timestamptz NULL,
      apps text[] NOT NULL DEFAULT '{}',
      blocked_until timestamptz NULL,
      block_count integer NOT NULL DEFAULT 0,
      note text NOT NULL DEFAULT '',
      CONSTRAINT pk_ip_records PRIMARY KEY (ip),
      CONSTRAINT ck_ip_records_state CHECK (state IN ('watch', 'temp', 'perm', 'trusted'))
    )`);
    await q.query(`CREATE TABLE settings (
      id integer NOT NULL,
      token_lifetime text NOT NULL,
      block_attempts integer NOT NULL,
      block_window integer NOT NULL,
      block_minutes integer NOT NULL,
      block_escalate boolean NOT NULL,
      session_inactivity text NOT NULL,
      CONSTRAINT pk_settings PRIMARY KEY (id),
      CONSTRAINT ck_settings_single_row CHECK (id = 1)
    )`);
    await q.query(`INSERT INTO settings VALUES (1, '1h', 5, 15, 15, true, '1h')`);
    await q.query(`CREATE TABLE token_deliveries (
      id uuid NOT NULL DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL,
      email text NOT NULL,
      channel text NOT NULL,
      masked text NOT NULL,
      sent_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      CONSTRAINT pk_token_deliveries PRIMARY KEY (id),
      CONSTRAINT ck_token_deliveries_channel CHECK (channel IN ('email', 'inapp'))
    )`);
  }

  async down(q: QueryRunner): Promise<void> {
    for (const t of [
      'token_deliveries',
      'settings',
      'ip_records',
      'apps',
      'user_tokens',
      'user_apps',
      'users',
      'admin_sessions',
      'admins',
    ])
      await q.query(`DROP TABLE ${t}`);
  }
}
