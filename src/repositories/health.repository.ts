import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export abstract class HealthRepository {
  /** True when the database answers. */
  abstract ping(): Promise<boolean>;
}

@Injectable()
export class TypeOrmHealthRepository extends HealthRepository {
  constructor(@InjectDataSource() private readonly ds: DataSource) {
    super();
  }
  async ping() {
    try {
      await this.ds.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }
}
