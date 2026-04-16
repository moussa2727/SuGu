import { useCallback } from "react";
import { useWebSocket } from "./useWebSocket";
import {
  CreateProductPayload,
  UpdateProductPayload,
  RemoveProductPayload,
  FindOneProductPayload,
  createProductPayloadSchema,
  updateProductPayloadSchema,
  removeProductPayloadSchema,
  findOneProductPayloadSchema,
} from "@/src/validators/websocket/products.validator";
import {
  ProductCreatedEvent,
  ProductUpdatedEvent,
  ProductDeletedEvent,
  ProductLowStockEvent,
  ProductOutOfStockEvent,
} from "@/src/types/websocket.types";

/**
 * Hook spécialisé pour les opérations WebSocket sur les produits
 */
export const useProductsWebSocket = () => {
  const { emit, on, isConnected, joinProductsNamespace } = useWebSocket();

  /**
   * Rejoindre le namespace des produits
   */
  const joinProducts = useCallback(() => {
    if (isConnected) {
      joinProductsNamespace();
    }
  }, [isConnected, joinProductsNamespace]);

  /**
   * Créer un produit
   */
  const createProduct = useCallback(
    (payload: CreateProductPayload) => {
      const validated = createProductPayloadSchema.parse(payload);
      emit("createProduct", validated);
    },
    [emit],
  );

  /**
   * Mettre à jour un produit
   */
  const updateProduct = useCallback(
    (payload: UpdateProductPayload) => {
      const validated = updateProductPayloadSchema.parse(payload);
      emit("updateProduct", validated);
    },
    [emit],
  );

  /**
   * Supprimer un produit
   */
  const removeProduct = useCallback(
    (payload: RemoveProductPayload) => {
      const validated = removeProductPayloadSchema.parse(payload);
      emit("removeProduct", validated);
    },
    [emit],
  );

  /**
   * Trouver un produit
   */
  const findOneProduct = useCallback(
    (payload: FindOneProductPayload) => {
      const validated = findOneProductPayloadSchema.parse(payload);
      emit("findOneProduct", validated);
    },
    [emit],
  );

  /**
   * S'abonner aux créations de produits
   */
  const onProductCreated = useCallback(
    (callback: (event: ProductCreatedEvent) => void) => {
      return on("productCreated", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux mises à jour de produits
   */
  const onProductUpdated = useCallback(
    (callback: (event: ProductUpdatedEvent) => void) => {
      return on("productUpdated", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux suppressions de produits
   */
  const onProductDeleted = useCallback(
    (callback: (event: ProductDeletedEvent) => void) => {
      return on("productDeleted", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux alertes de stock bas
   */
  const onProductLowStock = useCallback(
    (callback: (event: ProductLowStockEvent) => void) => {
      return on("productLowStock", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner aux ruptures de stock
   */
  const onProductOutOfStock = useCallback(
    (callback: (event: ProductOutOfStockEvent) => void) => {
      return on("productOutOfStock", callback as (event: unknown) => void);
    },
    [on],
  );

  /**
   * S'abonner à tous les événements de produits
   */
  const onAllProductEvents = useCallback(
    (
      callback: (
        event:
          | ProductCreatedEvent
          | ProductUpdatedEvent
          | ProductDeletedEvent
          | ProductLowStockEvent
          | ProductOutOfStockEvent,
      ) => void,
    ) => {
      const unsubscribers = [
        onProductCreated(callback),
        onProductUpdated(callback),
        onProductDeleted(callback),
        onProductLowStock(callback),
        onProductOutOfStock(callback),
      ];

      return () => {
        unsubscribers.forEach((unsubscribe) => unsubscribe());
      };
    },
    [
      onProductCreated,
      onProductUpdated,
      onProductDeleted,
      onProductLowStock,
      onProductOutOfStock,
    ],
  );

  return {
    // État
    isConnected,

    // Actions
    joinProducts,
    createProduct,
    updateProduct,
    removeProduct,
    findOneProduct,

    // Écouteurs d'événements
    onProductCreated,
    onProductUpdated,
    onProductDeleted,
    onProductLowStock,
    onProductOutOfStock,
    onAllProductEvents,
  };
};
