import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, type PoolClient, type QueryResultRow } from 'pg';

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool;

  constructor(config: ConfigService) {
    this.pool = new Pool({
      connectionString: config.getOrThrow<string>('DATABASE_URL'),
      max: 5,
      connectionTimeoutMillis: 2000,
      idleTimeoutMillis: 10000,
      statement_timeout: 1500,
      query_timeout: 2000,
    });

    this.pool.on('error', () => {
      this.logger.warn('Se interrumpió una conexión inactiva con PostgreSQL.');
    });
  }

  async isAvailable(): Promise<boolean> {
    try {
      const result = await this.pool.query<{ ready: number }>('SELECT 1 AS ready');
      return result.rows[0]?.ready === 1;
    } catch {
      this.logger.warn('PostgreSQL no respondió correctamente a la comprobación.');
      return false;
    }
  }

  query<Row extends QueryResultRow>(text: string, values?: unknown[]) {
    return this.pool.query<Row>(text, values);
  }

  async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
