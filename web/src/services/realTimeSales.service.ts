import { Socket } from "socket.io-client";
import {
  JoinCompanyRoomResponse,
  LeaveCompanyRoomResponse,
  JoinAdminRoomResponse,
  GetCompanySalesResponse,
} from "@/src/validators/websocket/realtime-sales.validator";

/**
 * Service pour la gestion des ventes temps réel par entreprise
 * Interface avec le OrdersGateway du backend
 */
class RealTimeSalesService {
  private socket: Socket | null = null;
  private callbacks: Map<string, (data: unknown) => void> = new Map();

  /**
   * Initialiser le service avec une instance WebSocket
   */
  initialize(socket: Socket) {
    this.socket = socket;
    this.setupEventListeners();
  }

  /**
   * Configurer les écouteurs d'événements
   */
  private setupEventListeners() {
    if (!this.socket) return;

    // Écouter les événements de connexion
    this.socket.on("connect", () => {
      console.log("Service ventes temps réel connecté");
    });

    this.socket.on("disconnect", () => {
      console.log("Service ventes temps réel déconnecté");
    });

    this.socket.on("connect_error", (error: unknown) => {
      console.error("Erreur de connexion service ventes temps réel:", error);
    });
  }

  /**
   * Rejoindre la room de son entreprise
   */
  async joinCompanyRoom(): Promise<JoinCompanyRoomResponse> {
    if (!this.socket) {
      throw new Error("WebSocket non initialisé");
    }

    return new Promise<JoinCompanyRoomResponse>((resolve, reject) => {
      this.socket!.emit(
        "joinCompanyRoom",
        {},
        (response: JoinCompanyRoomResponse) => {
          if (response.success) {
            console.log("Rejoint la room d'entreprise:", response.roomName);
            resolve(response);
          } else {
            console.error("Erreur joinCompanyRoom:", response.message);
            reject(new Error(response.message));
          }
        },
      );
    });
  }

  /**
   * Quitter la room de son entreprise
   */
  async leaveCompanyRoom(): Promise<LeaveCompanyRoomResponse> {
    if (!this.socket) {
      throw new Error("WebSocket non initialisé");
    }

    return new Promise<LeaveCompanyRoomResponse>((resolve, reject) => {
      this.socket!.emit(
        "leaveCompanyRoom",
        {},
        (response: LeaveCompanyRoomResponse) => {
          if (response.success) {
            console.log("Quitté la room d'entreprise");
            resolve(response);
          } else {
            console.error("Erreur leaveCompanyRoom:", response.message);
            reject(new Error(response.message));
          }
        },
      );
    });
  }

  /**
   * Rejoindre la room admin (pour les admins)
   */
  async joinAdminRoom(): Promise<JoinAdminRoomResponse> {
    if (!this.socket) {
      throw new Error("WebSocket non initialisé");
    }

    return new Promise<JoinAdminRoomResponse>((resolve, reject) => {
      this.socket!.emit(
        "joinAdminRoom",
        {},
        (response: JoinAdminRoomResponse) => {
          if (response.success) {
            console.log("Rejoint la room admin");
            resolve(response);
          } else {
            console.error("Erreur joinAdminRoom:", response.message);
            reject(new Error(response.message));
          }
        },
      );
    });
  }

  /**
   * Obtenir les ventes de son entreprise
   */
  async getCompanySales(filters?: {
    managerProfileId?: string;
    companySlug?: string;
  }): Promise<GetCompanySalesResponse> {
    if (!this.socket) {
      throw new Error("WebSocket non initialisé");
    }

    return new Promise<GetCompanySalesResponse>((resolve, reject) => {
      this.socket!.emit(
        "getCompanySales",
        filters || {},
        (response: GetCompanySalesResponse) => {
          if (response.orders) {
            console.log(
              "Ventes de l'entreprise récupérées:",
              response.orders.length,
            );
            resolve(response);
          } else {
            console.error(
              "Erreur getCompanySales:",
              "Erreur lors de la récupération des ventes",
            );
            reject(new Error("Erreur lors de la récupération des ventes"));
          }
        },
      );
    });
  }

  /**
   * S'abonner aux événements de ventes temps réel
   */
  onRealTimeSale(callback: (event: unknown) => void) {
    if (!this.socket) {
      throw new Error("WebSocket non initialisé");
    }

    this.socket.on("realTimeSale", callback);
  }

  /**
   * Se désabonner des événements de ventes temps réel
   */
  offRealTimeSale(callback?: (event: unknown) => void) {
    if (!this.socket) {
      throw new Error("WebSocket non initialisé");
    }

    this.socket.off("realTimeSale", callback);
  }

  /**
   * Déconnecter le service
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  /**
   * Vérifier si le WebSocket est connecté
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

// Exporter une instance singleton du service
export const realTimeSalesService = new RealTimeSalesService();
export default realTimeSalesService;
