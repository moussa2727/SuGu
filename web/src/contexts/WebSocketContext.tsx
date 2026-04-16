"use client";

import React, { createContext, useContext, ReactNode } from "react";
import { useWebSocket } from "../hooks/useWebSocket";

interface WebSocketContextType {
  // État
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  lastEvent: unknown;

  // Méthodes générales
  connect: () => Promise<void>;
  disconnect: () => void;
  on: (eventName: string, handler: (event: unknown) => void) => () => void;
  emit: (eventName: string, data?: unknown) => void;

  // Namespaces
  joinCompanyNamespace: () => void;
  joinProductsNamespace: () => void;
  joinOrdersNamespace: () => void;
  joinReviewsNamespace: () => void;
  joinPaymentsNamespace: () => void;
  joinAnalyticsNamespace: () => void;
  joinWebhooksNamespace: () => void;

  // Webhooks
  subscribeToOrder: (orderId: string) => void;
  subscribeToUser: (userId: string) => void;
  unsubscribe: (room: string) => void;
}

export const WebSocketContext = createContext<WebSocketContextType | undefined>(
  undefined,
);

interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketProvider: React.FC<WebSocketProviderProps> = ({
  children,
}) => {
  const websocket = useWebSocket();

  return (
    <WebSocketContext.Provider value={websocket}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocketContext = (): WebSocketContextType => {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error(
      "useWebSocketContext doit être utilisé dans un WebSocketProvider",
    );
  }
  return context;
};
