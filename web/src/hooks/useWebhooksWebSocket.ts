import { useCallback } from "react";
import { useWebSocket } from "./useWebSocket";
import {
  SubscribeToOrderPayload,
  SubscribeToUserPayload,
  UnsubscribePayload,
  subscribeToOrderPayloadSchema,
  subscribeToUserPayloadSchema,
  unsubscribePayloadSchema,
} from "@/src/validators/websocket/webhooks.validator";
import {
  WebhookEventReceived,
  PaymentCreatedEvent,
  PaymentUpdatedEvent,
  OrderCreatedEvent,
  OrderUpdatedEvent,
} from "@/src/types/websocket.types";

/**
 * Hook spécialisé pour les opérations WebSocket sur les webhooks
 */
export const useWebhooksWebSocket = () => {
  const {
    emit,
    on,
    isConnected,
    joinWebhooksNamespace,
    subscribeToOrder: baseSubscribeToOrder,
    subscribeToUser: baseSubscribeToUser,
    unsubscribe: baseUnsubscribe,
  } = useWebSocket();

  /**
   * Rejoindre le namespace des webhooks
   */
  const joinWebhooks = useCallback(() => {
    if (isConnected) {
      joinWebhooksNamespace();
    }
  }, [isConnected, joinWebhooksNamespace]);

  /**
   * S'abonner aux événements d'une commande
   */
  const subscribeToOrder = useCallback(
    (payload: SubscribeToOrderPayload) => {
      const validated = subscribeToOrderPayloadSchema.parse(payload);
      baseSubscribeToOrder(validated.orderId);
    },
    [baseSubscribeToOrder],
  );

  /**
   * S'abonner aux événements utilisateur
   */
  const subscribeToUser = useCallback(
    (payload: SubscribeToUserPayload) => {
      const validated = subscribeToUserPayloadSchema.parse(payload);
      baseSubscribeToUser(validated.userId);
    },
    [baseSubscribeToUser],
  );

  /**
   * Se désabonner d'une room
   */
  const unsubscribe = useCallback(
    (payload: UnsubscribePayload) => {
      const validated = unsubscribePayloadSchema.parse(payload);
      baseUnsubscribe(validated.room);
    },
    [baseUnsubscribe],
  );

  /**
   * S'abonner à tous les événements webhook
   */
  const onWebhookEvent = useCallback(
    (callback: (event: WebhookEventReceived) => void) => {
      return on("webhookEvent", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux événements de paiement
   */
  const onPaymentEvents = useCallback(
    (callback: (event: PaymentCreatedEvent | PaymentUpdatedEvent) => void) => {
      const unsubscribers = [
        on("paymentCreated", callback as (event: unknown) => void),
        on("paymentUpdated", callback as (event: unknown) => void),
      ];

      return () => {
        unsubscribers.forEach((unsubscribe) => unsubscribe());
      };
    },
    [on],
  );

  /**
   * S'abonner aux événements de commande
   */
  const onOrderEvents = useCallback(
    (callback: (event: OrderCreatedEvent | OrderUpdatedEvent) => void) => {
      const unsubscribers = [
        on("orderCreated", callback as (event: unknown) => void),
        on("orderUpdated", callback as (event: unknown) => void),
      ];

      return () => {
        unsubscribers.forEach((unsubscribe) => unsubscribe());
      };
    },
    [on],
  );

  /**
   * S'abonner aux événements de stock de produits
   */
  const onStockEvents = useCallback(
    (callback: (event: unknown) => void) => {
      const unsubscribers = [
        on("productLowStock", callback),
        on("productOutOfStock", callback),
      ];

      return () => {
        unsubscribers.forEach((unsubscribe) => unsubscribe());
      };
    },
    [on],
  );

  /**
   * Diffuser un événement système
   */
  const broadcastSystemEvent = useCallback(
    (event: unknown) => {
      emit("broadcastSystemEvent", event);
    },
    [emit],
  );

  return {
    // État
    isConnected,

    // Actions
    joinWebhooks,
    subscribeToOrder,
    subscribeToUser,
    unsubscribe,
    broadcastSystemEvent,

    // Écouteurs d'événements
    onWebhookEvent,
    onPaymentEvents,
    onOrderEvents,
    onStockEvents,
  };
};
