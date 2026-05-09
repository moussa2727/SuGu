// import { OrderItemResponseDto } from '../../../orders/dto/order-response.dto';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { OrderItemResponseDto } from '../../../orders/dto';

export interface OrderTemplateData {
  userName: string;
  orderNumber: string;
  status: string;
  message: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  discount?: number;
  total: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: Date;
  items: OrderItemResponseDto[];
}

export interface InvoiceTemplateData extends OrderTemplateData {
  invoiceNumber: string;
  date: Date;
  orderDate: Date;
}

export interface StockAlertTemplateData {
  userName: string;
  productName: string;
  currentStock: number;
  threshold: number;
  message: string;
}

export interface SystemTemplateData {
  userName: string;
  title: string;
  message: string;
  actionRequired?: string;
  hasSupportLink?: boolean;
}
