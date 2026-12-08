import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { databaseUrl } from '../config/env.js';
import { dataSourceOptions } from './db-url.js';

/** For the TypeORM CLI (scripts/db.sh): `typeorm -d dist/database/data-source.js migration:run`. */
export default new DataSource(dataSourceOptions(databaseUrl()));
