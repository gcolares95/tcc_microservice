"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var EventsGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventsGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const socket_io_1 = require("socket.io");
const common_1 = require("@nestjs/common");
const rabbitmq_service_1 = require("../rabbitmq/rabbitmq.service");
let EventsGateway = EventsGateway_1 = class EventsGateway {
    constructor(rabbitMQService) {
        this.rabbitMQService = rabbitMQService;
        this.logger = new common_1.Logger(EventsGateway_1.name);
        this.connectedClients = 0;
    }
    afterInit() {
        this.logger.log('WebSocket Gateway initialized');
        this.setupRabbitMQListeners();
        this.startPeriodicBroadcast();
    }
    handleConnection(client) {
        this.connectedClients++;
        this.logger.log(`Client connected: ${client.id} (total: ${this.connectedClients})`);
        client.emit('stats:update', this.buildStatsPayload());
        client.emit('messages:update', {
            messages: this.rabbitMQService.getMessageLog(30),
        });
    }
    handleDisconnect(client) {
        this.connectedClients--;
        this.logger.log(`Client disconnected: ${client.id} (total: ${this.connectedClients})`);
    }
    setupRabbitMQListeners() {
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
    startPeriodicBroadcast() {
        setInterval(() => {
            if (this.server && this.connectedClients > 0) {
                this.server.emit('stats:update', this.buildStatsPayload());
            }
        }, 2000);
    }
    buildStatsPayload() {
        const stats = this.rabbitMQService.getStats();
        const messages = this.rabbitMQService.getMessageLog(100);
        const queueStats = {};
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
    calcAvgTime(messages) {
        const timed = messages.filter(m => m.processingTime);
        if (!timed.length)
            return 0;
        return Math.round(timed.reduce((sum, m) => sum + m.processingTime, 0) / timed.length);
    }
};
exports.EventsGateway = EventsGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], EventsGateway.prototype, "server", void 0);
exports.EventsGateway = EventsGateway = EventsGateway_1 = __decorate([
    (0, common_1.Injectable)(),
    (0, websockets_1.WebSocketGateway)({
        cors: {
            origin: ['http://localhost:3000', 'http://frontend:3000'],
            credentials: true,
        },
    }),
    __metadata("design:paramtypes", [rabbitmq_service_1.RabbitMQService])
], EventsGateway);
//# sourceMappingURL=events.gateway.js.map