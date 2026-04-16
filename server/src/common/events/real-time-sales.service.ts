import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

export interface RealTimeSaleEvent {
  type:
    | 'NEW_ORDER'
    | 'ORDER_STATUS_UPDATE'
    | 'PAYMENT_CONFIRMED'
    | 'PRODUCT_SOLD';
  orderId: string;
  orderNumber: string;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    managerProfileId: string;
    companyName: string;
    companySlug: string;
  }>;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: Date;
}

@Injectable()
export class RealTimeSalesService {
  private readonly logger = new Logger(RealTimeSalesService.name);
  private server!: Server;

  setServer(server: Server) {
    this.server = server;
  }

  /**
   * Émettre un événement de vente temps réel aux managers concernés
   */
  emitRealTimeSaleEvent(event: RealTimeSaleEvent) {
    if (!this.server) {
      this.logger.warn('Server not initialized, cannot emit event');
      return;
    }

    // Émettre à tous les managers concernés par les produits vendus
    const uniqueCompanies = new Set(
      event.items.map((item) => item.managerProfileId),
    );

    uniqueCompanies.forEach((managerProfileId) => {
      const roomName = `company:${managerProfileId}`;
      const companyItems = event.items.filter(
        (item) => item.managerProfileId === managerProfileId,
      );

      this.server.to(roomName).emit('realTimeSale', {
        ...event,
        items: companyItems,
        isForManager: true,
      });

      this.logger.log(
        `Emitted realTimeSale to room: ${roomName} (${companyItems.length} items)`,
      );
    });

    // Émettre aux admins pour suivi global
    this.server.to('admins').emit('realTimeSale', {
      ...event,
      isForAdmin: true,
    });

    this.logger.log(`Emitted realTimeSale to admins room`);
  }

  /**
   * Notifier les managers lorsqu'un de leurs produits est vendu
   */
  notifyProductSold(
    productId: string,
    productName: string,
    quantity: number,
    managerProfileId: string,
    companyName: string,
    orderDetails: {
      orderId: string;
      orderNumber: string;
      totalAmount: number;
      orderStatus: string;
      paymentStatus: string;
    },
  ) {
    const event: RealTimeSaleEvent = {
      type: 'PRODUCT_SOLD',
      orderId: orderDetails.orderId,
      orderNumber: orderDetails.orderNumber,
      items: [
        {
          productId,
          productName,
          quantity,
          unitPrice: 0, // Sera calculé si nécessaire
          subtotal: 0, // Sera calculé si nécessaire
          managerProfileId,
          companyName,
          companySlug: '', // Sera ajouté si nécessaire
        },
      ],
      totalAmount: orderDetails.totalAmount,
      orderStatus: orderDetails.orderStatus,
      paymentStatus: orderDetails.paymentStatus,
      createdAt: new Date(),
    };

    this.emitRealTimeSaleEvent(event);
  }

  /**
   * Notifier les managers d'un changement de statut de commande
   */
  notifyOrderStatusUpdate(
    orderId: string,
    orderNumber: string,
    newStatus: string,
    items: RealTimeSaleEvent['items'],
  ) {
    const event: RealTimeSaleEvent = {
      type: 'ORDER_STATUS_UPDATE',
      orderId,
      orderNumber,
      items,
      totalAmount: items.reduce((sum, item) => sum + item.subtotal, 0),
      orderStatus: newStatus,
      paymentStatus: 'PENDING', // Valeur par défaut
      createdAt: new Date(),
    };

    this.emitRealTimeSaleEvent(event);
  }

  /**
   * Notifier les managers d'une confirmation de paiement
   */
  notifyPaymentConfirmed(
    orderId: string,
    orderNumber: string,
    items: RealTimeSaleEvent['items'],
    totalAmount: number,
  ) {
    const event: RealTimeSaleEvent = {
      type: 'PAYMENT_CONFIRMED',
      orderId,
      orderNumber,
      items,
      totalAmount,
      orderStatus: 'CONFIRMED',
      paymentStatus: 'PAID',
      createdAt: new Date(),
    };

    this.emitRealTimeSaleEvent(event);
  }
}
