// prisma.service.ts
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private pool!: Pool;

  constructor() {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    const adapter = new PrismaPg(pool);
    super({ adapter });
    this.pool = pool;
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Prisma client initialisé');

      await this.pool.query('SELECT 1');
      this.logger.log('Connexion PostgreSQL verifiée');
    } catch (error) {
      this.logger.error('Echec de connexion a PostgreSQL', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
    await this.$disconnect();
    this.logger.log('Connexions fermées proprement');
  }
}
