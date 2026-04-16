import { io, Socket } from "socket.io-client";

export class WebSocketService {
  private socket: Socket | null = null;
  private readonly serverUrl: string;

  constructor() {
    this.serverUrl = process.env.NEXT_PUBLIC_WS_URL!;
  }

  /**
   * Connexion au serveur WebSocket avec authentification JWT
   */
  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.socket = io(this.serverUrl, {
          auth: { token },
          transports: ["websocket"],
          reconnection: true,
          reconnectionAttempts: 10,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          randomizationFactor: 0.5,
          timeout: 20000,
        });

        this.socket.on("connect", () => {
          console.log("WebSocket connecté");
          resolve();
        });

        this.socket.on("connect_error", (error) => {
          console.error("Erreur de connexion WebSocket:", error);
          reject(error);
        });

        this.socket.on("disconnect", (reason) => {
          console.log("WebSocket déconnecté:", reason);

          // Auto-reconnect si la déconnexion n'est pas volontaire
          if (reason === "io server disconnect" || reason === "ping timeout") {
            console.log("Tentative de reconnexion automatique...");
            setTimeout(() => {
              if (token) {
                this.connect(token).catch(console.error);
              }
            }, 2000);
          }
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Déconnexion du serveur WebSocket
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      console.log("🔌 WebSocket déconnecté manuellement");
    }
  }

  /**
   * Vérifier si le WebSocket est connecté
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  /**
   * Health check - ping le serveur
   */
  async healthCheck(): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.socket?.connected) {
        resolve(false);
        return;
      }

      const timeout = setTimeout(() => {
        resolve(false);
      }, 5000);

      this.socket.emit("ping", () => {
        clearTimeout(timeout);
        resolve(true);
      });
    });
  }

  /**
   * Obtenir l'instance Socket
   */
  getSocket(): Socket | null {
    return this.socket;
  }

  /**
   * Rejoindre un namespace spécifique
   */
  joinNamespace(namespace: string): Socket {
    if (!this.socket) {
      throw new Error("WebSocket non connecté");
    }

    return this.socket.emit("joinNamespace", namespace);
  }

  /**
   * Méthodes pour chaque module
   */

  // Company
  joinCompanyNamespace() {
    return this.socket?.emit("/companies");
  }

  // Products
  joinProductsNamespace() {
    return this.socket?.emit("/products");
  }

  // Orders
  joinOrdersNamespace() {
    return this.socket?.emit("/orders");
  }

  // Reviews
  joinReviewsNamespace() {
    return this.socket?.emit("/reviews");
  }

  // Payments
  joinPaymentsNamespace() {
    return this.socket?.emit("/payments");
  }

  // Analytics
  joinAnalyticsNamespace() {
    return this.socket?.emit("/analytics");
  }

  // Webhooks
  joinWebhooksNamespace() {
    return this.socket?.emit("/webhooks");
  }

  /**
   * S'abonner aux événements d'une commande (webhooks)
   */
  subscribeToOrder(orderId: string): void {
    this.socket?.emit("subscribeToOrder", orderId);
  }

  /**
   * S'abonner aux événements utilisateur (webhooks)
   */
  subscribeToUser(userId: string): void {
    this.socket?.emit("subscribeToUser", userId);
  }

  /**
   * Se désabonner d'une room (webhooks)
   */
  unsubscribe(room: string): void {
    this.socket?.emit("unsubscribe", room);
  }
}

// Instance singleton
export const websocketService = new WebSocketService();
