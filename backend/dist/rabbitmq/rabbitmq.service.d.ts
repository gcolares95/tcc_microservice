import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { EventEmitter } from 'events';
export interface QueueStats {
    name: string;
    messages: number;
    consumers: number;
    messagesReady: number;
    messagesUnacknowledged: number;
}
export interface MessageRecord {
    id: string;
    queue: string;
    exchange: string;
    routingKey: string;
    payload: any;
    timestamp: Date;
    status: 'published' | 'consumed' | 'failed';
    processingTime?: number;
}
export declare class RabbitMQService extends EventEmitter implements OnModuleInit, OnModuleDestroy {
    private readonly logger;
    private connection;
    private channel;
    private publishChannel;
    private readonly QUEUES;
    private readonly EXCHANGES;
    private messageLog;
    private stats;
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    connect(): Promise<void>;
    private setupInfrastructure;
    private startConsumers;
    publishMessage(queue: string, payload: any, exchange?: string, routingKey?: string): Promise<MessageRecord>;
    private updateThroughput;
    getStats(): {
        totalPublished: number;
        totalConsumed: number;
        totalFailed: number;
        messagesPerSecond: number;
        lastMinuteMessages: number[];
    };
    getMessageLog(limit?: number): MessageRecord[];
    getQueues(): string[];
    getExchanges(): string[];
    isConnected(): boolean;
    private generateId;
    private disconnect;
}
