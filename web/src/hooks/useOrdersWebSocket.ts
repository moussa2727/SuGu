import { useCallback } from "react";
import { useWebSocket } from "./useWebSocket";
import {
  UpdateOrderPayload,
  UpdateOrderStatusPayload,
  UpdateOrderPaymentStatusPayload,
  updateOrderPayloadSchema,
  updateOrderStatusPayloadSchema,
} from "@/src/validators/websocket/orders.validator";
import {
  OrderUpdatedEvent,
  OrderStatusChangedEvent,
  OrderCreatedEvent,
  OrderDeletedEvent,
} from "@/src/types/websocket.types";
import { updatePaymentStatusPayloadSchema } from "@/src/validators/websocket/payments.validator";

/**
 * Hook spécialisé pour les opérations WebSocket sur les commandes
 */
export const useOrdersWebSocket = () => {
  const { emit, on, isConnected, joinOrdersNamespace, subscribeToOrder } =
    useWebSocket();

  /**
   * Rejoindre le namespace des commandes
   */
  const joinOrders = useCallback(() => {
    if (isConnected) {
      joinOrdersNamespace();
    }
  }, [isConnected, joinOrdersNamespace]);

  /**
   * Mettre à jour une commande
   */
  const updateOrder = useCallback(
    (payload: UpdateOrderPayload) => {
      const validated = updateOrderPayloadSchema.parse(payload);
      emit("updateOrder", validated);
    },
    [emit],
  );

  /**
   * Mettre à jour le statut d'une commande
   */
  const updateOrderStatus = useCallback(
    (payload: UpdateOrderStatusPayload) => {
      const validated = updateOrderStatusPayloadSchema.parse(payload);
      emit("updateOrderStatus", validated);
    },
    [emit],
  );

  /**
   * Mettre à jour le statut de paiement
   */
  const updatePaymentStatus = useCallback(
    (payload: UpdateOrderPaymentStatusPayload) => {
      const validated = updatePaymentStatusPayloadSchema.parse(payload);
      emit("updatePaymentStatus", validated);
    },
    [emit],
  );

  /**
   * S'abonner aux mises à jour d'une commande spécifique
   */
  const subscribeToOrderUpdates = useCallback(
    (
      orderId: string,
      callback: (event: OrderUpdatedEvent | OrderStatusChangedEvent) => void,
    ) => {
      return on("orderUpdated", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux changements de statut
   */
  const onOrderStatusChanged = useCallback(
    (callback: (event: OrderStatusChangedEvent) => void) => {
      return on("orderStatusChanged", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux nouvelles commandes
   */
  const onOrderCreated = useCallback(
    (callback: (event: OrderCreatedEvent) => void) => {
      return on("orderCreated", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux suppressions de commandes
   */
  const onOrderDeleted = useCallback(
    (callback: (event: OrderDeletedEvent) => void) => {
      return on("orderDeleted", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner à tous les événements de commande
   */
  const onAllOrderEvents = useCallback(
    (
      callback: (
        event:
          | OrderCreatedEvent
          | OrderUpdatedEvent
          | OrderStatusChangedEvent
          | OrderDeletedEvent,
      ) => void,
    ) => {
      const unsubscribers = [
        onOrderCreated(callback),
        onOrderStatusChanged(callback),
        on("orderUpdated", callback as (event: unknown) => void),
        onOrderDeleted(callback),
      ];

      return () => {
        unsubscribers.forEach((unsubscribe) => unsubscribe());
      };
    },
    [onOrderCreated, onOrderStatusChanged, on, onOrderDeleted],
  );

  return {
    // État
    isConnected,

    // Actions
    joinOrders,
    updateOrder,
    updateOrderStatus,
    updatePaymentStatus,
    subscribeToOrderUpdates,
    subscribeToOrder,

    // Écouteurs d'événements
    onOrderStatusChanged,
    onOrderCreated,
    onOrderDeleted,
    onAllOrderEvents,
  };
};
