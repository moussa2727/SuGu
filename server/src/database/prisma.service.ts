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

  // Middleware pour la gestion des dates
  enableShutdownHooks() {
    process.on('beforeExit', () => {
      void this.$disconnect();
    });
  }

  // Nettoyage de la base de données pour les tests
  async cleanDatabase() {
    // Supprimer les données dans l'ordre inverse des dépendances
    await this.payment.deleteMany();
    await this.orderItem.deleteMany();
    await this.order.deleteMany();
    await this.cartItem.deleteMany();
    await this.review.deleteMany();
    await this.productView.deleteMany();
    await this.stockMovement.deleteMany();
    await this.stockAlert.deleteMany();
    await this.productStatusLog.deleteMany();
    await this.productImage.deleteMany();
    await this.productTag.deleteMany();
    await this.product.deleteMany();
    await this.category.deleteMany();
    await this.tag.deleteMany();
    await this.managerProfile.deleteMany();
    await this.contact.deleteMany();
    await this.notification.deleteMany();
    await this.revokedToken.deleteMany();
    await this.resetToken.deleteMany();
    await this.refreshToken.deleteMany();
    await this.session.deleteMany();
    await this.loginHistory.deleteMany();
    await this.cart.deleteMany();
    await this.user.deleteMany();
  }
}
