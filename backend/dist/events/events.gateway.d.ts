import { OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
export declare class EventsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    private readonly rabbitMQService;
    server: Server;
    private readonly logger;
    private connectedClients;
    constructor(rabbitMQService: RabbitMQService);
    afterInit(): void;
    handleConnection(client: Socket): void;
    handleDisconnect(client: Socket): void;
    private setupRabbitMQListeners;
    private startPeriodicBroadcast;
    private buildStatsPayload;
    private calcAvgTime;
}
