process.env.BCRYPT_COST = '4';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../src/app.module.js';
import { hashSecret } from '../../src/common/auth/hash.js';
import { configureApp } from '../../src/common/http/configure-app.js';
import type { Store } from '../../src/modules/repositories.module.js';
import { AdminsRepository, type AdminRole } from '../../src/repositories/admins.repository.js';

/** The owner every booted app starts with. */
export const OWNER = {
  name: 'Owner',
  email: 'owner@example.com',
  passcode: '🍎🍌🍇🍉🍒🍋🥕🌽🍄🌵🌻🌙⭐🌞💧🧊🔥🌈⚡🎈',
};
/** A valid code that is nobody's passcode. */
export const WRONG = '🍎🍌🍇🍉🍒🍋🥕🌽🍄🌵🌻🌙⭐🌞💧🧊🔥🌈⚡🔑';

export interface Res {
  status: number;
  /** The whole envelope (`success`, `data` or `error`, `timestamp`). */
  body: any;
  /** `body.data` on success. */
  data: any;
  headers: Headers;
}

export interface Client {
  app: INestApplication;
  base: string;
  call: (method: string, path: string, body?: unknown, token?: string, headers?: Record<string, string>) => Promise<Res>;
  /** Signs in as the owner (or anyone else) and returns the bearer token. */
  signIn: (email?: string, passcode?: string) => Promise<string>;
  /** Adds an admin straight into the repository and returns their passcode. */
  addAdmin: (email: string, role: AdminRole, passcode?: string, name?: string) => Promise<string>;
}

/** Boots the whole API (in-memory store unless told otherwise) on a random port; each call goes over real HTTP. */
export async function boot(store: Store = { kind: 'memory' }, env: NodeJS.ProcessEnv = process.env): Promise<Client> {
  const mod = await Test.createTestingModule({ imports: [AppModule.forRoot(store)] }).compile();
  const app = mod.createNestApplication({ logger: false });
  configureApp(app, env);
  await app.init();
  await app.listen(0);
  const base = (await app.getUrl()).replace('[::1]', 'localhost');
  const call: Client['call'] = async (method, path, body, token, headers = {}) => {
    const res = await fetch(base + '/api' + path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : null;
    return { status: res.status, body: parsed, data: parsed?.data, headers: res.headers };
  };
  const addAdmin: Client['addAdmin'] = async (email, role, passcode = OWNER.passcode, name = email.split('@')[0]) => {
    await app.get(AdminsRepository).create({
      id: randomUUID(),
      name,
      email,
      role,
      passcodeHash: await hashSecret(passcode),
      inactivity: '30m',
      lastSignInAt: null,
      createdAt: Date.now(),
    });
    return passcode;
  };
  if (!(await app.get(AdminsRepository).findByEmail(OWNER.email))) await addAdmin(OWNER.email, 'owner', OWNER.passcode, OWNER.name);
  const signIn: Client['signIn'] = async (email = OWNER.email, passcode = OWNER.passcode) => {
    const r = await call('POST', '/auth/admin/signin', { email, passcode });
    if (r.status !== 200) throw new Error(`sign-in failed: ${r.status} ${JSON.stringify(r.body)}`);
    return r.data.accessToken as string;
  };
  return { app, base, call, signIn, addAdmin };
}
