// ==================== FILE: cache/redis-socket.adapter.ts ====================
import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions, Server as SocketIOServer } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient, RedisClientType } from 'redis';

export class RedisSocketAdapter extends IoAdapter {
  private adapterConstructor: ReturnType<typeof createAdapter> | null = null;
  private pubClient: RedisClientType | null = null;
  private subClient: RedisClientType | null = null;

  async connectToRedis(): Promise<void> {
    const redisUrl = process.env.REDIS_URL;

    if (!redisUrl) {
      console.warn(
        'REDIS_URL not set, WebSocket will work without Redis adapter',
      );
      return;
    }

    try {
      this.pubClient = createClient({ url: redisUrl });
      this.subClient = this.pubClient.duplicate();

      if (this.pubClient && this.subClient) {
        await Promise.all([this.pubClient.connect(), this.subClient.connect()]);

        this.adapterConstructor = createAdapter(
          this.pubClient,
          this.subClient,
          {
            requestsTimeout: 5000,
            publishOnSpecificResponseChannel: true,
          },
        );

        console.log('Redis Socket.io adapter initialized');
      }
    } catch (error) {
      console.warn(
        'Failed to connect to Redis, WebSocket will work without Redis adapter:',
        error,
      );
      this.adapterConstructor = null;
    }
  }

  createIOServer(port: number, options?: ServerOptions): SocketIOServer {
    const server = super.createIOServer(port, {
      ...options,
      cors: {
        origin: process.env.FRONTEND_URL!,
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
      pingTimeout: 60000,
      pingInterval: 25000,
    }) as SocketIOServer;

    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }

    return server;
  }

  async disconnect(): Promise<void> {
    if (this.pubClient) {
      await this.pubClient.quit();
    }
    if (this.subClient) {
      await this.subClient.quit();
    }
  }

  isActive(): boolean {
    return this.adapterConstructor !== null;
  }

  getAdapterStats(): { isActive: boolean; connectedServers?: number } {
    return {
      isActive: this.isActive(),
      connectedServers: this.isActive() ? 1 : 0,
    };
  }
}
