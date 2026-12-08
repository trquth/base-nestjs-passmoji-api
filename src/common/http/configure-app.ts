import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { loadEnv } from '../../config/env.js';
import { VERSION } from '../version.js';

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Basic auth for the docs in production. Compared in constant time. */
function docsAuth(user: string, password: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    const [u, p] = header.startsWith('Basic ')
      ? Buffer.from(header.slice(6), 'base64').toString().split(':')
      : ['', ''];
    if (same(u ?? '', user) && same(p ?? '', password)) return next();
    res.setHeader('WWW-Authenticate', 'Basic realm="Passmoji API docs"');
    res.status(401).end();
  };
}

/**
 * Everything main.ts sets on the app, shared with the tests so they boot the same API:
 * the /api prefix, CORS from CORS_ORIGINS, and Swagger at /api/docs (gated in production).
 * Pipes, the exception filter, the response envelope and the auth guard are APP_* providers in AppModule.
 */
export function configureApp(app: INestApplication, source: NodeJS.ProcessEnv = process.env) {
  const env = loadEnv(source);
  app.setGlobalPrefix('api');
  if (env.corsOrigins.length)
    app.enableCors({
      origin: env.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Authorization', 'Content-Type'],
    });
  if (env.swagger.enabled) {
    if (env.nodeEnv === 'production') {
      const guard = docsAuth(env.swagger.user, env.swagger.password);
      app.use('/api/docs', guard);
      app.use('/api/docs-json', guard);
    }
    const doc = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Passmoji API')
        .setDescription('Emoji passcode sign-in for client apps, and the Passmoji Admin API.')
        .setVersion(VERSION)
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup('api/docs', app, doc, { jsonDocumentUrl: 'api/docs-json' });
  }
  return env;
}
