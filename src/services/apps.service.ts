import { Injectable } from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import { hashSecret } from '../common/auth/hash.js';
import { ErrorCode, err } from '../common/http/error-code.js';
import { CreateAppDto } from '../dtos/apps.dto.js';
import { type ClientApp, AppsRepository } from '../repositories/apps.repository.js';

const hex = (bytes: number) => randomBytes(bytes).toString('hex');
const toView = ({ secretHash: _omit, ...app }: ClientApp) => app;

@Injectable()
export class AppsService {
  constructor(private readonly apps: AppsRepository) {}

  async list() {
    const rows = await this.apps.list();
    return rows.map(toView);
  }

  /** Names only, for assigning apps to a user (both roles). No client ID, secret or redirect address. */
  async options() {
    return (await this.apps.list()).map((a) => ({
      id: a.id,
      name: a.name,
      letter: a.name.charAt(0).toUpperCase(),
    }));
  }

  /** Creates the app enabled. The secret is returned once and only its hash is kept. */
  async create(dto: CreateAppDto) {
    const name = dto.name.trim();
    if (!name)
      throw err(422, ErrorCode.VALIDATION_ERROR, 'Enter the app name.');
    if (await this.apps.findByName(name))
      throw err(
        422,
        ErrorCode.UNPROCESSABLE,
        'An app with this name already exists.',
      );
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'app';
    const secret = `pm_sk_${hex(16)}`;
    const app: ClientApp = {
      id: randomUUID(),
      name,
      platform: dto.platform ?? 'Web',
      redirectUri: dto.redirectUri,
      scopes: [...new Set(dto.scopes)],
      clientId: `pm_${slug}_${hex(3)}`,
      secretHash: await hashSecret(secret),
      enabled: true,
      createdAt: new Date().toISOString(),
    };
    await this.apps.save(app);
    return { ...toView(app), secret };
  }

  /** Makes a new secret; the old one stops working at once. */
  async rotateSecret(id: string) {
    const app = await this.mustFind(id);
    const secret = `pm_sk_${hex(16)}`;
    app.secretHash = await hashSecret(secret);
    await this.apps.save(app);
    return { id: app.id, clientId: app.clientId, secret };
  }

  async setEnabled(id: string, enabled: boolean) {
    const app = await this.mustFind(id);
    app.enabled = enabled;
    await this.apps.save(app);
    return toView(app);
  }

  /** Removes the app, its client ID and its secret. Users and their tokens are not touched here. */
  async remove(id: string) {
    if (!(await this.apps.delete(id)))
      throw err(404, ErrorCode.NOT_FOUND, 'App not found.');
  }

  private async mustFind(id: string) {
    const app = await this.apps.find(id);
    if (!app) throw err(404, ErrorCode.NOT_FOUND, 'App not found.');
    return app;
  }
}
