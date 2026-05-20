import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, Injectable } from '@nestjs/common';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://frontend:3000'],
    credentials: true,
  },
})
export class EventsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(EventsGateway.name);
  private connectedClients = 0;

  constructor(private readonly rabbitMQService: RabbitMQService) {}

  afterInit() {
    this.logger.log('WebSocket Gateway initialized');
    this.setupRabbitMQListeners();
    this.startPeriodicBroadcast();
  }

  handleConnection(client: Socket) {
    this.connectedClients++;
    this.logger.log(`Client connected: ${client.id} (total: ${this.connectedClients})`);

    // Send current state to new client
    client.emit('stats:update', this.buildStatsPayload());
    client.emit('messages:update', {
      messages: this.rabbitMQService.getMessageLog(30),
    });
  }

  handleDisconnect(client: Socket) {
    this.connectedClients--;
    this.logger.log(`Client disconnected: ${client.id} (total: ${this.connectedClients})`);
  }

  private setupRabbitMQListeners() {
    this.rabbitMQService.on('message:published', (record) => {
      this.server?.emit('message:new', { ...record, event: 'published' });
      this.server?.emit('stats:update', this.buildStatsPayload());
    });

    this.rabbitMQService.on('message:consumed', (record) => {
      this.server?.emit('message:new', { ...record, event: 'consumed' });
      this.server?.emit('stats:update', this.buildStatsPayload());
    });

    this.rabbitMQService.on('message:failed', (data) => {
      this.server?.emit('message:failed', data);
    });

    this.rabbitMQService.on('connected', () => {
      this.server?.emit('rabbitmq:connected', { connected: true });
    });
  }

  private startPeriodicBroadcast() {
    setInterval(() => {
      if (this.server && this.connectedClients > 0) {
        this.server.emit('stats:update', this.buildStatsPayload());
      }
    }, 2000);
  }

  private buildStatsPayload() {
    const stats = this.rabbitMQService.getStats();
    const messages = this.rabbitMQService.getMessageLog(100);

    const queueStats: Record<string, any> = {};
    for (const queue of this.rabbitMQService.getQueues()) {
      const queueMessages = messages.filter(m => m.queue === queue);
      queueStats[queue] = {
        total: queueMessages.length,
        consumed: queueMessages.filter(m => m.status === 'consumed').length,
        published: queueMessages.filter(m => m.status === 'published').length,
        avgProcessingTime: this.calcAvgTime(queueMessages),
      };
    }

    return {
      ...stats,
      connected: this.rabbitMQService.isConnected(),
      queueStats,
      timestamp: new Date().toISOString(),
    };
  }

  private calcAvgTime(messages: any[]): number {
    const timed = messages.filter(m => m.processingTime);
    if (!timed.length) return 0;
    return Math.round(timed.reduce((sum, m) => sum + m.processingTime, 0) / timed.length);
  }
}
