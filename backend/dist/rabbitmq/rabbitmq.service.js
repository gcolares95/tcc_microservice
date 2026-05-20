"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var RabbitMQService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RabbitMQService = void 0;
const common_1 = require("@nestjs/common");
const amqp = require("amqplib");
const events_1 = require("events");
let RabbitMQService = RabbitMQService_1 = class RabbitMQService extends events_1.EventEmitter {
    constructor() {
        super(...arguments);
        this.logger = new common_1.Logger(RabbitMQService_1.name);
        this.connection = null;
        this.channel = null;
        this.publishChannel = null;
        this.QUEUES = ['orders', 'notifications', 'payments', 'analytics', 'emails'];
        this.EXCHANGES = ['orders.exchange', 'notifications.exchange', 'payments.exchange'];
        this.messageLog = [];
        this.stats = {
            totalPublished: 0,
            totalConsumed: 0,
            totalFailed: 0,
            messagesPerSecond: 0,
            lastMinuteMessages: [],
        };
    }
    async onModuleInit() {
        await this.connect();
    }
    async onModuleDestroy() {
        await this.disconnect();
    }
    async connect() {
        try {
            const url = process.env.RABBITMQ_URL || 'amqp://admin:admin123@localhost:5672';
            this.logger.log(`Connecting to RabbitMQ at ${url}`);
            const conn = await amqp.connect(url);
            this.connection = conn;
            this.channel = await conn.createChannel();
            this.publishChannel = await conn.createChannel();
            this.connection.on('error', (err) => {
                this.logger.error('RabbitMQ connection error', err);
                setTimeout(() => this.connect(), 5000);
            });
            this.connection.on('close', () => {
                this.logger.warn('RabbitMQ connection closed, reconnecting...');
                setTimeout(() => this.connect(), 5000);
            });
            await this.setupInfrastructure();
            await this.startConsumers();
            this.logger.log('✅ RabbitMQ connected and infrastructure ready');
            this.emit('connected');
        }
        catch (error) {
            this.logger.error('Failed to connect to RabbitMQ', error.message);
            setTimeout(() => this.connect(), 5000);
        }
    }
    async setupInfrastructure() {
        for (const exchange of this.EXCHANGES) {
            await this.channel.assertExchange(exchange, 'direct', { durable: true });
        }
        for (const queue of this.QUEUES) {
            await this.channel.assertQueue(queue, {
                durable: true,
                arguments: {
                    'x-message-ttl': 60000,
                    'x-max-length': 1000,
                },
            });
        }
        await this.channel.bindQueue('orders', 'orders.exchange', 'order.created');
        await this.channel.bindQueue('orders', 'orders.exchange', 'order.updated');
        await this.channel.bindQueue('notifications', 'notifications.exchange', 'notify.email');
        await this.channel.bindQueue('notifications', 'notifications.exchange', 'notify.sms');
        await this.channel.bindQueue('payments', 'payments.exchange', 'payment.process');
    }
    async startConsumers() {
        for (const queue of this.QUEUES) {
            await this.channel.consume(queue, async (msg) => {
                if (!msg)
                    return;
                const startTime = Date.now();
                try {
                    const content = JSON.parse(msg.content.toString());
                    const processingTime = Date.now() - startTime + Math.floor(Math.random() * 50);
                    const record = {
                        id: content.id || this.generateId(),
                        queue,
                        exchange: msg.fields.exchange || 'default',
                        routingKey: msg.fields.routingKey,
                        payload: content,
                        timestamp: new Date(),
                        status: 'consumed',
                        processingTime,
                    };
                    this.messageLog.unshift(record);
                    if (this.messageLog.length > 200)
                        this.messageLog.pop();
                    this.stats.totalConsumed++;
                    this.channel.ack(msg);
                    this.emit('message:consumed', record);
                    this.updateThroughput();
                }
                catch (error) {
                    this.stats.totalFailed++;
                    this.channel.nack(msg, false, false);
                    this.emit('message:failed', { queue, error: error.message });
                }
            });
        }
    }
    async publishMessage(queue, payload, exchange, routingKey) {
        if (!this.publishChannel)
            throw new Error('Not connected to RabbitMQ');
        const id = this.generateId();
        const message = { ...payload, id, timestamp: new Date().toISOString() };
        const content = Buffer.from(JSON.stringify(message));
        const record = {
            id,
            queue,
            exchange: exchange || '',
            routingKey: routingKey || queue,
            payload: message,
            timestamp: new Date(),
            status: 'published',
        };
        if (exchange && routingKey) {
            this.publishChannel.publish(exchange, routingKey, content, {
                persistent: true,
                contentType: 'application/json',
            });
        }
        else {
            this.publishChannel.sendToQueue(queue, content, {
                persistent: true,
                contentType: 'application/json',
            });
        }
        this.stats.totalPublished++;
        this.messageLog.unshift(record);
        if (this.messageLog.length > 200)
            this.messageLog.pop();
        this.emit('message:published', record);
        this.updateThroughput();
        return record;
    }
    updateThroughput() {
        const now = Date.now();
        this.stats.lastMinuteMessages.push(now);
        this.stats.lastMinuteMessages = this.stats.lastMinuteMessages.filter(t => now - t < 60000);
        this.stats.messagesPerSecond = Math.round(this.stats.lastMinuteMessages.length / 60 * 10) / 10;
    }
    getStats() {
        return { ...this.stats };
    }
    getMessageLog(limit = 50) {
        return this.messageLog.slice(0, limit);
    }
    getQueues() {
        return this.QUEUES;
    }
    getExchanges() {
        return this.EXCHANGES;
    }
    isConnected() {
        return !!this.connection && !!this.channel;
    }
    generateId() {
        return Math.random().toString(36).substr(2, 9).toUpperCase();
    }
    async disconnect() {
        try {
            await this.channel?.close();
            await this.publishChannel?.close();
            if (this.connection)
                await this.connection.close();
        }
        catch (e) {
        }
    }
};
exports.RabbitMQService = RabbitMQService;
exports.RabbitMQService = RabbitMQService = RabbitMQService_1 = __decorate([
    (0, common_1.Injectable)()
], RabbitMQService);
//# sourceMappingURL=rabbitmq.service.js.map