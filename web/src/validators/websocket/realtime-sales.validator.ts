import { z } from "zod";
import { OrderResponse } from "@/src/types/orders.types";

/**
 * Schéma pour rejoindre une room d'entreprise
 * Basé sur la méthode joinCompanyRoom du OrdersGateway
 */
export const joinCompanyRoomSchema = z.object({});

/**
 * Schéma pour quitter une room d'entreprise
 * Basé sur la méthode leaveCompanyRoom du OrdersGateway
 */
export const leaveCompanyRoomSchema = z.object({});

/**
 * Schéma pour rejoindre la room admin
 * Basé sur la méthode joinAdminRoom du OrdersGateway
 */
export const joinAdminRoomSchema = z.object({});

/**
 * Schéma pour obtenir les ventes d'une entreprise
 * Basé sur la méthode getCompanySales du OrdersGateway
 */
export const getCompanySalesSchema = z.object({
  managerProfileId: z.string().uuid("ID du manager invalide").optional(),
  companySlug: z.string().optional(),
});

/**
 * Types inférés
 */
export type JoinCompanyRoomInput = z.infer<typeof joinCompanyRoomSchema>;
export type LeaveCompanyRoomInput = z.infer<typeof leaveCompanyRoomSchema>;
export type JoinAdminRoomInput = z.infer<typeof joinAdminRoomSchema>;
export type GetCompanySalesInput = z.infer<typeof getCompanySalesSchema>;

/**
 * Types pour les événements WebSocket de ventes temps réel
 * Basé sur RealTimeSaleEvent du backend
 */
export interface RealTimeSaleEvent {
  type:
    | "NEW_ORDER"
    | "ORDER_STATUS_UPDATE"
    | "PAYMENT_CONFIRMED"
    | "PRODUCT_SOLD";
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
  isForManager?: boolean;
  isForAdmin?: boolean;
}

/**
 * Type pour la réponse de joinCompanyRoom
 */
export interface JoinCompanyRoomResponse {
  success: boolean;
  message: string;
  roomName: string;
  companyName: string;
}

/**
 * Type pour la réponse de leaveCompanyRoom
 */
export interface LeaveCompanyRoomResponse {
  success: boolean;
  message: string;
}

/**
 * Type pour la réponse de joinAdminRoom
 */
export interface JoinAdminRoomResponse {
  success: boolean;
  message: string;
}

/**
 * Type pour la réponse de getCompanySales
 */
export interface GetCompanySalesResponse {
  orders: OrderResponse[];
  stats: {
    totalSales: number;
    totalOrders: number;
    totalItems: number;
    companyName: string;
  };
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
