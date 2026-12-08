import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    dbUrl: string;
  }
}

/**
 * The database the integration files run against: TEST_DATABASE_URL when set (a Neon dev branch, a local
 * Postgres), otherwise an in-process PGlite served over the Postgres wire protocol for this run only.
 */
export default async function setup(project: TestProject) {
  const given = process.env.TEST_DATABASE_URL;
  if (given) {
    project.provide('dbUrl', given);
    return;
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const { PGLiteSocketServer } = await import('@electric-sql/pglite-socket');
  const db = await PGlite.create();
  const port = 54_000 + Math.floor(Math.random() * 1_000);
  const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 20 });
  await server.start();
  project.provide('dbUrl', `postgres://postgres@127.0.0.1:${port}/postgres?sslmode=disable`);
  return async () => {
    await server.stop();
    await db.close();
  };
}
