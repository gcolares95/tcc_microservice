import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
export declare class StatsController {
    private readonly rabbitMQService;
    constructor(rabbitMQService: RabbitMQService);
    getStats(): {
        overview: {
            connected: boolean;
            queues: number;
            exchanges: number;
            totalPublished: number;
            totalConsumed: number;
            totalFailed: number;
            messagesPerSecond: number;
            lastMinuteMessages: number[];
        };
        queueStats: Record<string, {
            published: number;
            consumed: number;
            failed: number;
        }>;
        timeSeries: {
            published: number;
            consumed: number;
            label: string;
        }[];
    };
    private buildTimeSeries;
}
