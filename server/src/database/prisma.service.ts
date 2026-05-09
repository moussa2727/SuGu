import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(configService: ConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString:
          configService.get<string>('DATABASE_URL') || process.env.DATABASE_URL,
      }),
      log:
        process.env.NODE_ENV === 'development'
          ? ['warn', 'error'] // Moins de logs en développement
          : ['error'],
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}



// prisma.service.ts
// import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
// import { PrismaClient, Prisma } from '@prisma/client';
// import { PrismaPg } from '@prisma/adapter-pg';
// import { ConfigService } from '@nestjs/config';

// @Injectable()
// export class PrismaService implements OnModuleInit, OnModuleDestroy {
//   private readonly logger = new Logger(PrismaService.name);

//   // Client principal (écritures)
//   public primary: PrismaClient;

//   // Client read replica (lectures)
//   public replica: PrismaClient | null = null;

//   // Client par défaut (backward compatibility)
//   private defaultClient: PrismaClient;

//   constructor(private configService: ConfigService) {
//     const dbUrl = this.configService.get<string>('DATABASE_URL')!;
//     const replicaUrl = this.configService.get<string>('DATABASE_REPLICA_URL');

//     // Configuration du pool de connexions
//     const poolConfig = {
//       max: this.configService.get<number>('DB_MAX_CONNECTIONS') || 20,
//       idleTimeoutMillis: this.configService.get<number>('DB_IDLE_TIMEOUT') || 30000,
//       connectionTimeoutMillis: this.configService.get<number>('DB_CONNECTION_TIMEOUT') || 2000,
//     };

//     // Primary database adapter
//     const primaryAdapter = new PrismaPg({ connectionString: dbUrl });

//     // Client primary (écritures)
//     this.primary = new PrismaClient({
//       adapter: primaryAdapter,
//       log: this.getLogLevels(),
//       errorFormat: 'pretty',
//     });

//     // Read replica - si configurée et différente de la primary
//     if (replicaUrl && replicaUrl !== dbUrl) {
//       try {
//         const replicaAdapter = new PrismaPg({ connectionString: replicaUrl });
//         this.replica = new PrismaClient({
//           adapter: replicaAdapter,
//           log: this.getLogLevels(),
//           errorFormat: 'pretty',
//         });
//         this.logger.log('Read replica configured successfully');
//       } catch (error) {
//         this.logger.warn(`Failed to configure read replica: ${(error as Error).message}. Falling back to primary.`);
//         this.replica = null;
//       }
//     }

//     // Client par défaut (primary pour rétrocompatibilité)
//     this.defaultClient = this.primary;
//   }

//   /**
//    * Niveaux de logs selon l'environnement
//    */
//   private getLogLevels(): Array<Prisma.LogLevel | Prisma.LogDefinition> {
//     const isDev = process.env.NODE_ENV === 'development';
//     const isProd = process.env.NODE_ENV === 'production';

//     if (isDev) {
//       return [
//         { emit: 'event', level: 'query' },
//         { emit: 'stdout', level: 'info' },
//         { emit: 'stdout', level: 'warn' },
//         { emit: 'stdout', level: 'error' },
//       ];
//     }

//     if (isProd) {
//       return [
//         { emit: 'stdout', level: 'warn' },
//         { emit: 'stdout', level: 'error' },
//       ];
//     }

//     return ['warn', 'error'];
//   }

//   async onModuleInit() {
//     await this.primary.$connect();
//     this.logger.log('Primary database connected');

//     // Logger des requêtes en développement
//     if (process.env.NODE_ENV === 'development') {
//       this.primary.$on('query' as never, (e: any) => {
//         this.logger.debug(`Query: ${e.query} - Params: ${e.params} - Duration: ${e.duration}ms`);
//       });
//     }

//     if (this.replica) {
//       await this.replica.$connect();
//       this.logger.log('Read replica connected');
//     }
//   }

//   async onModuleDestroy() {
//     await this.primary.$disconnect();
//     if (this.replica) {
//       await this.replica.$disconnect();
//     }
//     this.logger.log('Database connections closed');
//   }

//   // ==================== ACCÈS AUX CLIENTS ====================

//   /**
//    * Client par défaut (primary) - pour rétrocompatibilité
//    * Usage: this.prisma.client.user.findMany()
//    */
//   get client(): PrismaClient {
//     return this.defaultClient;
//   }

//   /**
//    * Client pour les ÉCRITURES (create, update, delete, $transaction)
//    * Usage: this.prisma.write.user.create({ data })
//    */
//   get write(): PrismaClient {
//     return this.primary;
//   }

//   /**
//    * Client pour les LECTURES (findMany, findUnique, count, aggregate)
//    * Utilise la replica si disponible, sinon primary
//    * Usage: this.prisma.read.user.findMany()
//    */
//   get read(): PrismaClient {
//     return this.replica ?? this.primary;
//   }

//   /**
//    * Transaction avec isolation configurable
//    * Utilise TOUJOURS primary (les écritures)
//    * Usage: await this.prisma.$transaction(async (tx) => { ... })
//    */
//   async $transaction<T>(
//     fn: (tx: Prisma.TransactionClient) => Promise<T>,
//     options?: {
//       maxWait?: number;
//       timeout?: number;
//       isolationLevel?: Prisma.TransactionIsolationLevel;
//     }
//   ): Promise<T> {
//     return this.primary.$transaction(fn, options);
//   }

//   // ==================== UTILITAIRES ====================

//   /**
//    * Health check - tester la connexion des deux bases
//    */
//   async healthCheck(): Promise<{ primary: boolean; replica: boolean }> {
//     const result = { primary: false, replica: false };

//     try {
//       await this.primary.$queryRaw`SELECT 1`;
//       result.primary = true;
//     } catch (error) {
//       this.logger.error('Primary DB health check failed', error);
//     }

//     if (this.replica) {
//       try {
//         await this.replica.$queryRaw`SELECT 1`;
//         result.replica = true;
//       } catch (error) {
//         this.logger.error('Replica DB health check failed', error);
//       }
//     } else {
//       result.replica = result.primary;
//     }

//     return result;
//   }

//   /**
//    * Exécuter une requête SQL brute sur PRIMARY
//    */
//   async rawQuery<T = any>(query: string, params?: any[]): Promise<T[]> {
//     return this.primary.$queryRawUnsafe(query, ...(params || [])) as Promise<T[]>;
//   }

//   /**
//    * Exécuter une requête SQL brute sur READ REPLICA
//    */
//   async rawQueryRead<T = any>(query: string, params?: any[]): Promise<T[]> {
//     const client = this.replica ?? this.primary;
//     return client.$queryRawUnsafe(query, ...(params || [])) as Promise<T[]>;
//   }

//   // ==================== SOFT DELETE HELPERS ====================

//   /**
//    * Filtre global pour ignorer les soft-deleted records
//    * Usage: { where: { ...PrismaService.notDeleted } }
//    */
//   static get notDeleted(): Prisma.ProductWhereInput {
//     return { isDeleted: false };
//   }

//   /**
//    * Compte les soft-deleted records
//    */
//   async countDeleted(model: 'product' | 'user' | 'order', where?: Record<string, unknown>): Promise<number> {
//     const models = {
//       product: this.primary.product,
//       user: this.primary.user,
//       order: this.primary.order,
//     };

//     const client = models[model];
//     if (!client) return 0;

//     return client.count({
//       where: { ...where, isDeleted: true } as any,
//     });
//   }

//   /**
//    * Restaure un soft-deleted record
//    */
//   async restore(model: 'product' | 'user' | 'order', id: string): Promise<unknown> {
//     const models = {
//       product: this.primary.product,
//       user: this.primary.user,
//       order: this.primary.order,
//     };

//     const client = models[model];
//     if (!client) throw new Error(`Model ${model} not supported for restore`);

//     return client.update({
//       where: { id },
//       data: { isDeleted: false, deletedAt: null } as any,
//     });
//   }

//   // ==================== EXTENSION PRISMA (Soft delete automatique) ====================

//   /**
//    * Extension Prisma pour soft delete automatique
//    * Active le filtre isDeleted = false sur toutes les requêtes
//    *
//    * Usage: const prismaWithSoftDelete = this.prisma.withSoftDelete;
//    *        prismaWithSoftDelete.product.findMany() // exclut les soft-deleted
//    */
//   get withSoftDelete() {
//     return this.primary.$extends({
//       name: 'soft-delete',
//       query: {
//         product: {
//           async findMany({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//           async findUnique({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//           async findFirst({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//           async count({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//         },
//         user: {
//           async findMany({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//           async findUnique({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//           async findFirst({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//           async count({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//         },
//         order: {
//           async findMany({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//           async findUnique({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//           async findFirst({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//           async count({ args, query }) {
//             args.where = { ...args.where, isDeleted: false };
//             return query(args);
//           },
//         },
//       },
//     });
//   }
// }

// // Export du type pour les transactions
// export type PrismaTransactionClient = Prisma.TransactionClient;

// Corrige : src/orders/orders.controller.ts	Import JwtAuthGuard inutilisé assure toi de l'uiliser; 
// Applique: // logger.service.ts
// interface StructuredLog {
//   level: string;
//   message: string;
//   service: string;
//   environment: string;
//   traceId: string;
//   spanId: string;
//   userId?: string;
//   requestId?: string;
//   duration?: number;
//   metadata?: Record<string, unknown>;
// }
