import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUuid } from '../common/data/uuid.js';
import { Repository } from 'typeorm';
import { AppEntity } from '../entities/app.entity.js';

export interface ClientApp {
  id: string;
  name: string;
  platform: string;
  redirectUri: string;
  scopes: string[];
  clientId: string;
  secretHash: string;
  enabled: boolean;
  createdAt: string;
}

export abstract class AppsRepository {
  abstract list(): Promise<ClientApp[]>;
  abstract find(id: string): Promise<ClientApp | null>;
  abstract findByName(name: string): Promise<ClientApp | null>;
  abstract findByClientId(clientId: string): Promise<ClientApp | null>;
  abstract save(app: ClientApp): Promise<void>;
  abstract delete(id: string): Promise<boolean>;
}

const toApp = (r: AppEntity): ClientApp => ({
  id: r.id,
  name: r.name,
  platform: r.platform,
  redirectUri: r.redirectUri,
  scopes: r.scopes,
  clientId: r.clientId,
  secretHash: r.secretHash,
  enabled: r.enabled,
  createdAt: r.createdAt.toISOString(),
});

@Injectable()
export class TypeOrmAppsRepository extends AppsRepository {
  constructor(
    @InjectRepository(AppEntity) private readonly rows: Repository<AppEntity>,
  ) {
    super();
  }
  async list() {
    return (await this.rows.find({ order: { createdAt: 'ASC', name: 'ASC' } })).map(toApp);
  }
  async find(id: string) {
    if (!isUuid(id)) return null;
    const r = await this.rows.findOneBy({ id });
    return r ? toApp(r) : null;
  }
  async findByName(name: string) {
    const r = await this.rows
      .createQueryBuilder('a')
      .where('lower(a.name) = lower(:name)', { name })
      .getOne();
    return r ? toApp(r) : null;
  }
  async findByClientId(clientId: string) {
    const r = await this.rows.findOneBy({ clientId });
    return r ? toApp(r) : null;
  }
  async save(a: ClientApp) {
    await this.rows.save({ ...a, createdAt: new Date(a.createdAt) });
  }
  async delete(id: string) {
    if (!isUuid(id)) return false;
    return ((await this.rows.delete({ id })).affected ?? 0) > 0;
  }
}
