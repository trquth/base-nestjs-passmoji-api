export interface Env {
  port: number;
  nodeEnv: string;
  jwtSecret: string;
  /** Origins allowed by CORS. Empty means CORS is off. */
  corsOrigins: string[];
  swagger: { enabled: boolean; user: string; password: string };
  mail: {
    host: string | null;
    port: number;
    user: string | null;
    password: string | null;
    from: string;
  };
  /** Passmoji Admin address, used for the sign-in link in admin passcode emails. */
  adminUrl: string;
}

const list = (v: string | undefined) =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

/** Fails fast on a missing or weak setting. Never echoes a value. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const jwtSecret = source.JWT_SECRET ?? '';
  if (jwtSecret.length < 32)
    throw new Error('JWT_SECRET must be at least 32 characters.');
  const nodeEnv = source.NODE_ENV ?? 'development';
  const swaggerEnabled =
    nodeEnv !== 'production' || source.SWAGGER_ENABLED === 'true';
  if (
    nodeEnv === 'production' &&
    swaggerEnabled &&
    (!source.SWAGGER_USER || !source.SWAGGER_PASSWORD)
  )
    throw new Error(
      'SWAGGER_USER and SWAGGER_PASSWORD are required when SWAGGER_ENABLED=true in production.',
    );
  return {
    port: Number(source.PORT ?? 3000),
    nodeEnv,
    jwtSecret,
    corsOrigins: list(source.CORS_ORIGINS),
    swagger: {
      enabled: swaggerEnabled,
      user: source.SWAGGER_USER ?? '',
      password: source.SWAGGER_PASSWORD ?? '',
    },
    mail: {
      host: source.SMTP_HOST || null,
      port: Number(source.SMTP_PORT ?? 587),
      user: source.SMTP_USER || null,
      password: source.SMTP_PASSWORD || null,
      from: source.MAIL_FROM || 'Passmoji <no-reply@passmoji.local>',
    },
    adminUrl: source.ADMIN_URL || 'http://localhost:5173',
  };
}

/** The Postgres connection string. Required whenever the API runs on the database. */
export function databaseUrl(source: NodeJS.ProcessEnv = process.env): string {
  const url = source.DATABASE_URL ?? '';
  if (!url)
    throw new Error(
      'DATABASE_URL is required: set it to the Postgres connection string.',
    );
  return url;
}
