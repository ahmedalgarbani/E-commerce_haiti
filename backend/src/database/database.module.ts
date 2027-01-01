import { Global, Inject, Injectable, Module, type OnApplicationShutdown } from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { fileURLToPath } from 'node:url';
import { Pool, type PoolClient } from 'pg';
import { env } from '../config/env.js';
import * as schema from './schema/index.js';

export const DB = Symbol('DB');
const POOL = Symbol('POOL');

export type Database = NodePgDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
/** Anything that can run a query: the database itself or an open transaction. */
export type Executor = Database | Transaction;

export const InjectDb = () => Inject(DB);

const MIGRATIONS_FOLDER = fileURLToPath(new URL('../../drizzle', import.meta.url));
const MIGRATION_LOCK = 7_204_119;

export function openDatabase(pool: Pool | PoolClient): Database {
  return drizzle(pool, { schema, casing: 'snake_case' });
}

/** Applies pending migrations; the lock keeps two starting containers from doing it at once. */
export async function migrateDatabase(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('select pg_advisory_lock($1)', [MIGRATION_LOCK]);
    await migrate(openDatabase(client), { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await client.query('select pg_advisory_unlock($1)', [MIGRATION_LOCK]);
    client.release();
  }
}

@Injectable()
class PoolCloser implements OnApplicationShutdown {
  constructor(@Inject(POOL) private readonly pool: Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    {
      provide: POOL,
      useFactory: async () => {
        const pool = new Pool({ connectionString: env.DATABASE_URL, max: 10 });
        await migrateDatabase(pool);
        return pool;
      },
    },
    { provide: DB, useFactory: openDatabase, inject: [POOL] },
    PoolCloser,
  ],
  exports: [DB],
})
export class DatabaseModule {}
