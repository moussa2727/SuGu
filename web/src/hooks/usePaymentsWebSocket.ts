import { useCallback } from "react";
import { useWebSocket } from "./useWebSocket";
import {
  UpdatePaymentPayload,
  UpdatePaymentStatusPayload,
  FindAllPaymentsPayload,
  updatePaymentPayloadSchema,
  updatePaymentStatusPayloadSchema,
  findAllPaymentsPayloadSchema,
} from "@/src/validators/websocket/payments.validator";
import {
  PaymentCreatedEvent,
  PaymentUpdatedEvent,
  PaymentStatusChangedEvent,
  PaymentDeletedEvent,
} from "@/src/types/websocket.types";

/**
 * Hook spécialisé pour les opérations WebSocket sur les paiements
 */
export const usePaymentsWebSocket = () => {
  const { emit, on, isConnected, joinPaymentsNamespace } = useWebSocket();

  /**
   * Rejoindre le namespace des paiements
   */
  const joinPayments = useCallback(() => {
    if (isConnected) {
      joinPaymentsNamespace();
    }
  }, [isConnected, joinPaymentsNamespace]);

  /**
   * Créer un paiement
   */
  const createPayment = useCallback(
    (payload: unknown) => {
      emit("createPayment", payload);
    },
    [emit],
  );

  /**
   * Mettre à jour un paiement
   */
  const updatePayment = useCallback(
    (payload: UpdatePaymentPayload) => {
      const validated = updatePaymentPayloadSchema.parse(payload);
      emit("updatePayment", validated);
    },
    [emit],
  );

  /**
   * Mettre à jour le statut d'un paiement
   */
  const updatePaymentStatus = useCallback(
    (payload: UpdatePaymentStatusPayload) => {
      const validated = updatePaymentStatusPayloadSchema.parse(payload);
      emit("updatePaymentStatus", validated);
    },
    [emit],
  );

  /**
   * Lister les paiements
   */
  const findAllPayments = useCallback(
    (payload?: FindAllPaymentsPayload) => {
      const validated = payload
        ? findAllPaymentsPayloadSchema.parse(payload)
        : {};
      emit("findAllPayments", validated);
    },
    [emit],
  );

  /**
   * Trouver un paiement
   */
  const findOnePayment = useCallback(
    (id: string) => {
      emit("findOnePayment", id);
    },
    [emit],
  );

  /**
   * Supprimer un paiement
   */
  const removePayment = useCallback(
    (id: string) => {
      emit("removePayment", id);
    },
    [emit],
  );

  /**
   * S'abonner aux créations de paiements
   */
  const onPaymentCreated = useCallback(
    (callback: (event: PaymentCreatedEvent) => void) => {
      return on("paymentCreated", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux mises à jour de paiements
   */
  const onPaymentUpdated = useCallback(
    (callback: (event: PaymentUpdatedEvent) => void) => {
      return on("paymentUpdated", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux changements de statut de paiement
   */
  const onPaymentStatusChanged = useCallback(
    (callback: (event: PaymentStatusChangedEvent) => void) => {
      return on("paymentStatusChanged", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux suppressions de paiements
   */
  const onPaymentDeleted = useCallback(
    (callback: (event: PaymentDeletedEvent) => void) => {
      return on("paymentDeleted", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner à tous les événements de paiement
   */
  const onAllPaymentEvents = useCallback(
    (
      callback: (
        event:
          | PaymentCreatedEvent
          | PaymentUpdatedEvent
          | PaymentStatusChangedEvent
          | PaymentDeletedEvent,
      ) => void,
    ) => {
      const unsubscribers = [
        onPaymentCreated(callback),
        onPaymentUpdated(callback),
        onPaymentStatusChanged(callback),
        onPaymentDeleted(callback),
      ];

      return () => {
        unsubscribers.forEach((unsubscribe) => unsubscribe());
      };
    },
    [
      onPaymentCreated,
      onPaymentUpdated,
      onPaymentStatusChanged,
      onPaymentDeleted,
    ],
  );

  return {
    // État
    isConnected,

    // Actions
    joinPayments,
    createPayment,
    updatePayment,
    updatePaymentStatus,
    findAllPayments,
    findOnePayment,
    removePayment,

    // Écouteurs d'événements
    onPaymentCreated,
    onPaymentUpdated,
    onPaymentStatusChanged,
    onPaymentDeleted,
    onAllPaymentEvents,
  };
};
