import { useEffect, useCallback, useRef, useState } from 'react';
import { useAuthStore } from '@/src/stores/authStore';
import { useOrdersStore } from '@/src/stores/ordersStore';
import {
  OrderResponse,
  OrderStatus,
  PaymentStatus,
} from '@/src/types/orders.types';
import {
  RealTimeSaleEvent,
  JoinCompanyRoomResponse,
  LeaveCompanyRoomResponse,
  JoinAdminRoomResponse,
  GetCompanySalesResponse,
} from '@/src/validators/websocket/realtime-sales.validator';
import { io, Socket } from 'socket.io-client';

interface UseRealTimeSalesOptions {
  autoConnect?: boolean;
}

interface UseRealTimeSalesReturn {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;

  // Méthodes WebSocket
  joinCompanyRoom: () => Promise<JoinCompanyRoomResponse>;
  leaveCompanyRoom: () => Promise<LeaveCompanyRoomResponse>;
  joinAdminRoom: () => Promise<JoinAdminRoomResponse>;
  getCompanySales: (filters?: {
    managerProfileId?: string;
    companySlug?: string;
  }) => Promise<GetCompanySalesResponse>;

  // État
  currentRoom: string | null;
  roomType: 'company' | 'admin' | null;
}

/**
 * Hook pour la gestion des ventes temps réel par entreprise
 * Correspond au OrdersGateway du backend avec tracking par entreprise
 * Version corrigée pour éviter les erreurs React d'accès aux refs
 */
export function useRealTimeSales(
  options: UseRealTimeSalesOptions = {}
): UseRealTimeSalesReturn {
  const { token } = useAuthStore();
  const { setOrders, addOrder, updateOrder, updateOrderStatus } =
    useOrdersStore();

  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentRoom, setCurrentRoom] = useState<string | null>(null);
  const [roomType, setRoomType] = useState<'company' | 'admin' | null>(null);
  const connectCalledRef = useRef(false);

  // Connexion au WebSocket
  useEffect(() => {
    if (!token) return;

    // Éviter les reconnexions multiples
    if (connectCalledRef.current) return;
    connectCalledRef.current = true;

    // Utiliser setTimeout pour éviter les setState synchrones
    setTimeout(() => {
      setIsConnecting(true);
      setError(null);
    }, 0);

    const socketInstance = io('/orders', {
      auth: { token },
      transports: ['websocket'],
      upgrade: false,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketRef.current = socketInstance;

    // Connexion établie
    socketInstance.on('connect', () => {
      setIsConnected(true);
      setIsConnecting(false);
      setError(null);
      console.log('Connecté au WebSocket des ventes temps réel');
    });

    // Déconnexion
    socketInstance.on('disconnect', () => {
      setIsConnected(false);
      setCurrentRoom(null);
      setRoomType(null);
      console.log('Déconnecté du WebSocket des ventes temps réel');
    });

    // Erreurs
    socketInstance.on('connect_error', error => {
      setIsConnected(false);
      setIsConnecting(false);
      setError(error.message || 'Erreur de connexion');
      console.error('Erreur de connexion WebSocket:', error);
    });

    // Événements de ventes temps réel
    socketInstance.on('realTimeSale', (event: RealTimeSaleEvent) => {
      console.log('Nouvelle vente temps réel:', event);

      // Mettre à jour les commandes dans le store
      if (event.type === 'NEW_ORDER') {
        // Convertir l'événement en OrderResponse partiel
        const orderResponse: Partial<OrderResponse> = {
          id: event.orderId,
          orderNumber: event.orderNumber,
          clientId: '',
          clientName: '',
          clientPhone: '',
          clientEmail: '',
          subtotal: event.totalAmount,
          shippingCost: 0,
          taxAmount: 0,
          discount: 0,
          totalAmount: event.totalAmount,
          orderStatus: event.orderStatus as OrderStatus,
          paymentStatus: event.paymentStatus as PaymentStatus,
          items: event.items.map(item => ({
            id: '',
            productId: item.productId,
            productName: item.productName,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            subtotal: item.subtotal,
            managerProfileId: item.managerProfileId,
            companyName: item.companyName,
            companySlug: item.companySlug,
          })),
          createdAt: event.createdAt.toISOString(),
          updatedAt: event.createdAt.toISOString(),
        };
        addOrder(orderResponse as OrderResponse);
      } else if (event.type === 'ORDER_STATUS_UPDATE') {
        updateOrderStatus(event.orderId, event.orderStatus as OrderStatus);
      } else if (event.type === 'PAYMENT_CONFIRMED') {
        updateOrder(event.orderId, {
          paymentStatus: event.paymentStatus as PaymentStatus,
          orderStatus: event.orderStatus as OrderStatus,
        });
      }
    });

    // Connexion automatique si option activée
    if (options.autoConnect !== false) {
      socketInstance.connect();
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      connectCalledRef.current = false;
    };
  }, [
    token,
    options.autoConnect,
    addOrder,
    updateOrder,
    updateOrderStatus,
    setOrders,
  ]);

  // Rejoindre la room de son entreprise
  const joinCompanyRoom =
    useCallback(async (): Promise<JoinCompanyRoomResponse> => {
      if (!socketRef.current) {
        throw new Error('WebSocket non connecté');
      }

      return new Promise<JoinCompanyRoomResponse>(resolve => {
        socketRef.current!.emit(
          'joinCompanyRoom',
          {},
          (response: JoinCompanyRoomResponse) => {
            if (response.success) {
              setCurrentRoom(response.roomName);
              setRoomType('company');
              console.log("Rejoint la room d'entreprise:", response.roomName);
            } else {
              setError(response.message);
            }
            resolve(response);
          }
        );
      });
    }, []);

  // Quitter la room de son entreprise
  const leaveCompanyRoom =
    useCallback(async (): Promise<LeaveCompanyRoomResponse> => {
      if (!socketRef.current) {
        throw new Error('WebSocket non connecté');
      }

      return new Promise<LeaveCompanyRoomResponse>(resolve => {
        socketRef.current!.emit(
          'leaveCompanyRoom',
          {},
          (response: LeaveCompanyRoomResponse) => {
            if (response.success) {
              setCurrentRoom(null);
              setRoomType(null);
              console.log("Quitté la room d'entreprise");
            } else {
              setError(response.message);
            }
            resolve(response);
          }
        );
      });
    }, []);

  // Rejoindre la room admin (pour les admins)
  const joinAdminRoom =
    useCallback(async (): Promise<JoinAdminRoomResponse> => {
      if (!socketRef.current) {
        throw new Error('WebSocket non connecté');
      }

      return new Promise<JoinAdminRoomResponse>(resolve => {
        socketRef.current!.emit(
          'joinAdminRoom',
          {},
          (response: JoinAdminRoomResponse) => {
            if (response.success) {
              setCurrentRoom('admins');
              setRoomType('admin');
              console.log('Rejoint la room admin');
            } else {
              setError(response.message);
            }
            resolve(response);
          }
        );
      });
    }, []);

  // Obtenir les ventes de son entreprise
  const getCompanySales = useCallback(
    async (filters?: {
      managerProfileId?: string;
      companySlug?: string;
    }): Promise<GetCompanySalesResponse> => {
      if (!socketRef.current) {
        throw new Error('WebSocket non connecté');
      }

      return new Promise<GetCompanySalesResponse>(resolve => {
        socketRef.current!.emit(
          'getCompanySales',
          filters || {},
          (response: GetCompanySalesResponse) => {
            if (response.orders) {
              // Mettre à jour le store avec les commandes filtrées
              setOrders({
                data: response.orders,
                meta: response.meta,
              });
            } else {
              setError('Erreur lors de la récupération des ventes');
            }
            resolve(response);
          }
        );
      });
    },
    [setOrders]
  );

  // Le socket n'est pas exposé directement pour éviter les erreurs React
  // Les fonctions utiliseront socketRef.current directement

  return {
    isConnected,
    isConnecting,
    error,

    // Méthodes
    joinCompanyRoom,
    leaveCompanyRoom,
    joinAdminRoom,
    getCompanySales,

    // État
    currentRoom,
    roomType,
  };
}
